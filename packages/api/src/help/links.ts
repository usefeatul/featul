import { asc, eq } from "drizzle-orm";
import { helpArticle, helpCollection, workspace } from "@featul/db";
import { ImportFetchError, safeFetchText } from "./import/fetch";

type Db = any;

const MAX_EXTERNAL_LINKS = 80;
const CONCURRENCY = 10;
const TIMEOUT_MS = 5_000;

export type BrokenLink = {
  articleId: string;
  articleTitle: string;
  href: string;
  reason: string;
  /** The words the link is on, and the rest of their paragraph either side. */
  context: LinkContext | null;
};

export type LinkContext = { before: string; text: string; after: string };

export type BrokenLinkReport = {
  links: BrokenLink[];
  checked: number;
  /** External links past the per-check cap. */
  skipped: number;
  /** External links have yet to be checked. */
  partial?: boolean;
};

type Article = {
  id: string;
  title: string;
  slug: string;
  status: string;
  collectionId: string | null;
  content: unknown;
};

type PortalTargets = {
  hosts: Set<string>;
  articles: Map<string, string>;
  collections: Set<string>;
};

/** Every link mark in a Tiptap document. */
export function extractLinks(node: unknown, into: Set<string> = new Set()) {
  if (!node || typeof node !== "object") return into;
  const { marks, content } = node as {
    marks?: { type?: string; attrs?: { href?: unknown } }[];
    content?: unknown[];
  };
  for (const mark of marks ?? []) {
    if (mark.type === "link") into.add(String(mark.attrs?.href ?? "").trim());
  }
  for (const child of content ?? []) extractLinks(child, into);
  return into;
}

/** How much of the paragraph is kept each side of a link. */
const AROUND = 120;

type TextNode = { type?: string; text?: unknown; marks?: { type?: string; attrs?: { href?: unknown } }[]; content?: unknown[] };

/** Where each address is first used: the linked words and their surroundings. */
export function linkContexts(node: unknown, into: Map<string, LinkContext> = new Map()) {
  if (!node || typeof node !== "object") return into;
  const children = ((node as TextNode).content ?? []) as TextNode[];
  if (!children.some((child) => typeof child?.text === "string")) {
    for (const child of children) linkContexts(child, into);
    return into;
  }
  const texts = children.map((child) => (typeof child?.text === "string" ? child.text : ""));
  const hrefs = children.map((child) => {
    const mark = child?.marks?.find((m) => m.type === "link");
    return mark ? String(mark.attrs?.href ?? "").trim() : null;
  });
  for (let start = 0; start < children.length; start++) {
    const href = hrefs[start];
    if (href === null || href === undefined || into.has(href)) continue;
    // Bold or italic words split one link into several runs.
    let end = start + 1;
    while (end < children.length && hrefs[end] === href) end++;
    const before = texts.slice(0, start).join("");
    const after = texts.slice(end).join("");
    into.set(href, {
      before: before.length > AROUND ? `…${before.slice(-AROUND)}` : before,
      text: texts.slice(start, end).join(""),
      after: after.length > AROUND ? `${after.slice(0, AROUND)}…` : after,
    });
  }
  return into;
}

/** Why a portal path leads nowhere, or null when it resolves (or isn't a help center page). */
function checkPortalPath(path: string, targets: PortalTargets): string | null {
  const [root, kind, slug, extra] = path.split("/").filter(Boolean);
  if (root !== "help" || !kind) return null;
  if (extra || !slug) return "Page doesn't exist";
  if (kind === "articles") {
    const status = targets.articles.get(slug);
    if (!status) return "Article doesn't exist";
    return status === "published" ? null : "Article isn't published";
  }
  if (kind === "collections") {
    return targets.collections.has(slug) ? null : "Collection is missing or has no published articles";
  }
  return "Page doesn't exist";
}

type Classified = { external: string } | { reason: string | null };

export function classifyLink(href: string, targets: PortalTargets): Classified {
  if (!href) return { reason: "Link has no address" };
  if (href.startsWith("#")) return { reason: null };
  const absolute = href.startsWith("//") ? `https:${href}` : href;
  if (/^https?:\/\//i.test(absolute)) {
    let url: URL;
    try {
      url = new URL(absolute);
    } catch {
      return { reason: "Address isn't valid" };
    }
    // Our own pages are checked against the database instead of being fetched.
    if (targets.hosts.has(url.hostname.toLowerCase())) {
      return { reason: checkPortalPath(url.pathname, targets) };
    }
    return { external: url.toString() };
  }
  // mailto:, tel: and other schemes can't be checked.
  if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return { reason: null };
  if (href.startsWith("/")) {
    return { reason: checkPortalPath(href.split(/[?#]/)[0]!, targets) };
  }
  return { reason: "Address is missing https:// or a leading /" };
}

/** Only failures a reader would hit; bot blocks such as 401, 403 and 429 are left alone. */
async function checkExternal(url: string): Promise<string | null> {
  let status = 0;
  try {
    await safeFetchText(url, {
      maxBytes: 1,
      timeoutMs: TIMEOUT_MS,
      onStatus: (value) => {
        status = value;
      },
    });
  } catch (error) {
    return error instanceof ImportFetchError ? error.message : "Couldn't reach it";
  }
  if (!status) return "Couldn't reach it";
  if (status === 404 || status === 410) return "Page not found";
  if (status >= 500) return `Server error (${status})`;
  return null;
}

export async function findBrokenHelpLinks(
  db: Db,
  workspaceId: string,
  { external: checkOthers = true }: { external?: boolean } = {},
): Promise<BrokenLinkReport> {
  const [[ws], articles, collections] = await Promise.all([
    db
      .select({ slug: workspace.slug, customDomain: workspace.customDomain })
      .from(workspace)
      .where(eq(workspace.id, workspaceId))
      .limit(1),
    db
      .select({
        id: helpArticle.id,
        title: helpArticle.title,
        slug: helpArticle.slug,
        status: helpArticle.status,
        collectionId: helpArticle.collectionId,
        content: helpArticle.content,
      })
      .from(helpArticle)
      .where(eq(helpArticle.workspaceId, workspaceId))
      .orderBy(asc(helpArticle.title)) as Promise<Article[]>,
    db
      .select({ id: helpCollection.id, slug: helpCollection.slug })
      .from(helpCollection)
      .where(eq(helpCollection.workspaceId, workspaceId)) as Promise<{ id: string; slug: string }[]>,
  ]);

  const rootDomain = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || "featul.com").trim().toLowerCase();
  const published = new Set(articles.filter((a) => a.status === "published").map((a) => a.collectionId));
  const targets: PortalTargets = {
    hosts: new Set(
      [ws ? `${ws.slug}.${rootDomain}` : "", ws?.customDomain?.trim().toLowerCase() ?? ""].filter(Boolean),
    ),
    articles: new Map(articles.map((a) => [a.slug, a.status])),
    collections: new Set(collections.filter((c) => published.has(c.id)).map((c) => c.slug)),
  };

  const found = articles.flatMap((article) => {
    const contexts = linkContexts(article.content);
    return [...extractLinks(article.content)].map((href) => ({
      article,
      href,
      context: contexts.get(href) ?? null,
      result: classifyLink(href, targets),
    }));
  });

  const external = [...new Set(found.flatMap((f) => ("external" in f.result ? [f.result.external] : [])))];
  const queue = checkOthers ? external.slice(0, MAX_EXTERNAL_LINKS) : [];
  const reasons = new Map<string, string | null>();
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      for (let url = queue.shift(); url; url = queue.shift()) {
        reasons.set(url, await checkExternal(url));
      }
    }),
  );

  const links = found.flatMap(({ article, href, context, result }) => {
    const reason = "external" in result ? reasons.get(result.external) : result.reason;
    return reason ? [{ articleId: article.id, articleTitle: article.title, href, reason, context }] : [];
  });
  if (!checkOthers) {
    const unchecked = found.filter((f) => "external" in f.result).length;
    return { links, checked: found.length - unchecked, skipped: unchecked, partial: unchecked > 0 };
  }
  const skipped = Math.max(external.length - MAX_EXTERNAL_LINKS, 0);
  return { links, checked: found.length - skipped, skipped };
}
