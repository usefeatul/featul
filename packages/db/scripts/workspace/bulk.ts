import { and, eq, like } from "drizzle-orm";
import { board, comment, db, post, postTag, tag, user, vote, widgetUser, workspace, workspaceMember } from "../../index";

/**
 * Adds a large number of mock requests to a workspace that already has the data from
 * scripts/workspace/mock.ts, to see how the app holds up at scale. Every row has a
 * `mock_bulk_` id, so `--clean` here removes only these, and mock.ts --clean removes them too.
 *
 *   bun scripts/workspace/bulk.ts <workspaceId> [count=1000] [--clean]
 */

if ((process.env.DATABASE_URL ?? "").includes("orange-darkness")) {
  throw new Error("Refusing to seed mock data into the production database.");
}

let seed = 20261231;
function rand() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
const pick = <T>(items: readonly T[]) => items[Math.floor(rand() * items.length)]!;
const chance = (p: number) => rand() < p;
function sample<T>(items: readonly T[], count: number) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

const NOW = Date.now();
const DAY = 86_400_000;
const daysAgo = (days: number) => new Date(NOW - days * DAY);
const between = (from: Date, to = new Date(NOW)) =>
  new Date(from.getTime() + rand() * Math.max(0, to.getTime() - from.getTime()));
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

// Each run gets its own tag, so running again adds another batch instead of clashing.
const RUN = NOW.toString(36).slice(-5);
let counter = 0;
const id = (kind: string) => `mock_bulk_${RUN}_${kind}_${++counter}`;

async function insert<T>(table: any, rows: T[]) {
  for (let i = 0; i < rows.length; i += 400) {
    await db.insert(table).values(rows.slice(i, i + 400) as any);
  }
}

// Titles are put together from parts, so a thousand of them read differently.
const FEATURE_VERBS = ["Add", "Allow", "Support", "Let us", "Show", "Improve", "Make it possible to", "Option to", "Bring back", "Simplify"];
const FEATURE_THINGS = [
  "custom statuses", "saved views", "bulk editing", "CSV export", "keyboard shortcuts", "dark mode", "SSO with Okta",
  "Slack alerts", "Linear sync", "Jira sync", "HubSpot sync", "a public API", "webhooks", "custom fields", "due dates",
  "owner assignment", "tag groups", "vote limits", "private boards", "guest voting", "email digests", "a timeline view",
  "AI summaries", "duplicate detection", "comment threads", "rich text replies", "file attachments", "screen recordings",
  "roadmap embeds", "changelog scheduling", "RSS feeds", "multi-language portals", "custom domains", "audit logs",
  "revenue tracking", "segments", "priority scores", "read-only roles", "approval flows", "an iOS app", "an Android app",
];
const FEATURE_PLACES = [
  "on the roadmap", "in the widget", "on the public portal", "in the dashboard", "for admins", "for enterprise plans",
  "in the changelog", "in the help center", "per board", "per team", "in email notifications", "on mobile", "",
];
const BUG_AREAS = ["Widget", "Roadmap", "Changelog", "Search", "Comments", "Voting", "Login", "Notifications", "Export", "Editor", "Billing page", "Help center", "Sidebar", "Settings", "Tag picker", "Status menu"];
const BUG_PROBLEMS = [
  "freezes", "shows a blank screen", "loads very slowly", "loses unsaved changes", "shows the wrong count",
  "breaks with long titles", "ignores the language setting", "crashes after an update", "duplicates items",
  "throws a 500 error", "flickers while scrolling", "does not respect dark mode", "cuts off text", "logs me out",
];
const BUG_WHEN = ["on Safari", "on Firefox", "on iPad", "on Android", "on Windows", "with a slow connection", "after switching workspaces", "with more than 500 items", "when zoomed in", "in Chrome 131", ""];
const LONG_TAILS = [
  "because our whole support team relies on this every single day and the workaround is painful",
  "which is the main thing stopping us from moving the rest of our company over",
  "so that we can stop copying everything into a spreadsheet at the end of each quarter",
];
const DESCRIPTIONS = [
  "This comes up on almost every customer call.",
  "We have a workaround for now but it costs us a few hours a week.",
  "Two other teams here asked for the same thing.",
  "Happy to jump on a call and show how we would use it.",
  "Not urgent, but it would make a real difference.",
  "This is blocking our rollout to the rest of the company.",
  "Steps to reproduce: open the page, wait a few seconds, then try again. It happens about half the time.",
  "We are on the Pro plan with around forty people using the dashboard daily.",
];
const USER_COMMENTS = ["+1, we need this too.", "Any update on this?", "This would save us so much time.", "Same issue here since last week.", "Would love to see this soon!", "Is there a workaround in the meantime?", "Our team voted for this as our top request."];
const TEAM_COMMENTS = ["Thanks for the report, we are looking into it.", "This is on our list for next quarter.", "We shipped a first version, let us know what you think.", "Could you share a screenshot?", "Merged a few similar requests into this one."];

function makeTitle(i: number, bug: boolean) {
  let title: string;
  if (bug) {
    title = `${pick(BUG_AREAS)} ${pick(BUG_PROBLEMS)} ${pick(BUG_WHEN)}`.trim();
  } else {
    const verb = pick(FEATURE_VERBS);
    const thing = pick(FEATURE_THINGS);
    title = `${verb} ${verb === "Let us" || verb === "Make it possible to" ? `use ${thing}` : thing} ${pick(FEATURE_PLACES)}`.trim();
  }
  // A few very long titles, to see how rows and the peek cope.
  if (i % 37 === 0) title = `${title} ${pick(LONG_TAILS)}`;
  return title.charAt(0).toUpperCase() + title.slice(1);
}

async function clean(workspaceId: string) {
  const boards = await db.select({ id: board.id }).from(board).where(eq(board.workspaceId, workspaceId));
  for (const b of boards) {
    await db.delete(post).where(and(eq(post.boardId, b.id), like(post.id, "mock\\_bulk\\_%")));
  }
  console.log("Removed bulk mock requests.");
}

async function main() {
  const workspaceId = process.argv[2];
  if (!workspaceId) throw new Error("Usage: bun scripts/workspace/bulk.ts <workspaceId> [count=1000] [--clean]");
  const [ws] = await db.select().from(workspace).where(eq(workspace.id, workspaceId)).limit(1);
  if (!ws) throw new Error(`Workspace ${workspaceId} not found`);
  if (process.argv.includes("--clean")) return clean(ws.id);
  const count = Number(process.argv.find((a, i) => i > 2 && /^\d+$/.test(a)) ?? 1000);

  const boards = await db.select().from(board).where(eq(board.workspaceId, ws.id));
  const featureBoard = boards.find((b) => b.slug === "features");
  const bugBoard = boards.find((b) => b.slug === "bugs");
  if (!featureBoard || !bugBoard) throw new Error("Expected features and bugs boards");

  seed += NOW % 100_000;

  const customers = await db.select({ id: widgetUser.id, name: widgetUser.name }).from(widgetUser)
    .where(eq(widgetUser.workspaceId, ws.id));
  const team = await db.select({ id: user.id, name: user.name, role: workspaceMember.role }).from(workspaceMember)
    .innerJoin(user, eq(user.id, workspaceMember.userId)).where(eq(workspaceMember.workspaceId, ws.id));
  const tags = await db.select().from(tag).where(eq(tag.workspaceId, ws.id));
  if (customers.length === 0) throw new Error("No portal users. Run scripts/workspace/mock.ts first.");
  const writers = team.filter((m) => m.role !== "viewer");

  const statuses: [string, number][] = [["pending", 0.25], ["review", 0.14], ["planned", 0.2], ["progress", 0.14], ["completed", 0.21], ["closed", 0.06]];
  const status = () => {
    let r = rand();
    for (const [name, weight] of statuses) if ((r -= weight) <= 0) return name;
    return "pending";
  };

  const posts = Array.from({ length: count }, (_, i) => {
    const bug = chance(0.3);
    const title = makeTitle(i, bug);
    // Spread over two years, busier recently.
    const age = Math.pow(rand(), 1.6) * 730;
    const createdAt = daysAgo(age);
    const roll = rand();
    const author = roll < 0.7 ? "customer" : roll < 0.85 ? "team" : "guest";
    return {
      id: id("post"),
      boardId: bug ? bugBoard.id : featureBoard.id,
      title,
      content: `${pick(DESCRIPTIONS)}\n\n${pick(DESCRIPTIONS)}`,
      slug: `${slugify(title).slice(0, 80)}-${RUN}${counter}`,
      authorId: author === "team" ? pick(team).id : null,
      widgetUserId: author === "customer" ? pick(customers).id : null,
      isAnonymous: author === "guest",
      metadata: author === "guest" ? { fingerprint: `mock_bulk_fp_author_${i}` } : null,
      source: (author === "team" ? "board" : chance(0.5) ? "widget" : "board") as "board" | "widget",
      status: (age < 2 && chance(0.3) ? "pending_approval" : "published") as "published" | "pending_approval",
      roadmapStatus: age < 3 ? "pending" : status(),
      upvotes: 0,
      commentCount: 0,
      publishedAt: createdAt,
      createdAt,
      updatedAt: chance(0.5) ? between(createdAt) : createdAt,
      tagIds: sample(tags, chance(0.25) ? 0 : int(1, 3)).map((t) => t.id),
    };
  });

  const people = [
    ...customers.map((c) => ({ widgetUserId: c.id })),
    ...team.map((m) => ({ userId: m.id })),
    ...Array.from({ length: 40 }, (_, i) => ({ fingerprint: `mock_bulk_fp_${i}` })),
  ];
  const votes: (typeof vote.$inferInsert)[] = [];
  const comments: (typeof comment.$inferInsert & { id: string })[] = [];
  for (const p of posts) {
    if (p.status !== "published") continue;
    const voters = sample(people, Math.max(0, Math.floor(Math.pow(rand(), 3) * 180)));
    for (const voter of voters) {
      const at = between(p.createdAt);
      votes.push({ id: id("vote"), postId: p.id, type: "upvote", ...voter, createdAt: at, updatedAt: at });
    }
    p.upvotes = voters.length;

    const roots = Math.floor(Math.pow(rand(), 2) * 6);
    for (let i = 0; i < roots; i++) {
      const byTeam = chance(0.25);
      const member = pick(writers.length ? writers : team);
      const customer = pick(customers);
      const createdAt = between(p.createdAt);
      comments.push({
        id: id("comment"), postId: p.id, parentId: null, depth: 0,
        content: byTeam ? pick(TEAM_COMMENTS) : pick(USER_COMMENTS),
        authorId: byTeam ? member.id : null, widgetUserId: byTeam ? null : customer.id,
        authorName: byTeam ? member.name : customer.name, isInternal: false,
        createdAt, updatedAt: createdAt,
      });
      p.commentCount++;
      if (createdAt > p.updatedAt) p.updatedAt = createdAt;
    }
  }

  await insert(post, posts.map(({ tagIds: _tagIds, ...row }) => row));
  await insert(postTag, posts.flatMap((p) => p.tagIds.map((t) => ({ id: id("posttag"), postId: p.id, tagId: t, createdAt: p.createdAt }))));
  await insert(vote, votes);
  await insert(comment, comments);

  console.log(`Added ${posts.length} requests, ${votes.length} votes and ${comments.length} comments to "${ws.name}".`);
}

main().then(() => process.exit(0), (error) => {
  console.error(error);
  process.exit(1);
});
