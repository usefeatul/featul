import type { NextRequest } from "next/server";
import { db } from "@featul/db";
import { getHelpArticlePageData } from "@featul/api/help/queries";
import { HELP_ORIGINAL_LOCALE, isHelpTranslationLocale } from "@featul/api/help/locales";
import { helpArticleMarkdown } from "@featul/api/help/markdown";
import { helpArticleHref } from "@/components/subdomain/help/content";
import { decodeSegment } from "../../../segment";

type Context = { params: Promise<{ subdomain: string; article: string }> };

/**
 * An article as plain Markdown, for "View as Markdown", "Copy as Markdown" and the AI chats
 * that read it. Reached as /help/articles/{slug}.md (or /{locale}.md); the proxy maps it here.
 */
export async function GET(req: NextRequest, { params }: Context) {
  const { subdomain, article } = await params;
  const requested = req.nextUrl.searchParams.get("locale") || HELP_ORIGINAL_LOCALE;
  const locale = isHelpTranslationLocale(requested) ? requested : HELP_ORIGINAL_LOCALE;

  const data = await getHelpArticlePageData(db, subdomain, decodeSegment(article), locale);
  if (!data) {
    return new Response("Not found\n", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  }

  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || req.nextUrl.host;
  const proto = req.headers.get("x-forwarded-proto") || (/localhost|127\.0\.0\.1/.test(host) ? "http" : "https");
  const { article: entry } = data;
  const body = helpArticleMarkdown({
    title: entry.title,
    summary: entry.summary,
    content: entry.content,
    updatedAt: entry.updatedAt,
    url: `${proto}://${host}${helpArticleHref(entry.addresses[entry.locale] ?? entry.slug, entry.locale)}`,
  });

  return new Response(body, {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "cache-control": "public, s-maxage=60, stale-while-revalidate=300",
      "x-robots-tag": "noindex",
    },
  });
}
