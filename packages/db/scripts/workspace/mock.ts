import { and, eq, inArray, like } from "drizzle-orm";
import {
  activityLog,
  board,
  changelogEntry,
  changelogMention,
  comment,
  commentEmojiReaction,
  commentMention,
  commentReaction,
  commentReport,
  db,
  helpArticle,
  helpCollection,
  helpSearchDaily,
  post,
  postMerge,
  postReport,
  postTag,
  postUpdate,
  tag,
  user,
  vote,
  widgetUser,
  workspace,
  workspaceInvite,
  workspaceMember,
} from "../../index";
import { ARTICLES, COLLECTIONS } from "../help/content";

/**
 * Fills a workspace with mock people, requests, votes, comments, changelog entries,
 * reports, notifications and activity. Every row has a `mock_` id, so `--clean`
 * removes it again, along with the data from scripts/help and all help search stats.
 *
 *   bun scripts/workspace/mock.ts <workspaceId> [--clean]
 */

if ((process.env.DATABASE_URL ?? "").includes("orange-darkness")) {
  throw new Error("Refusing to seed mock data into the production database.");
}

let seed = 20261228;
/** Seeded so reruns produce the same data. */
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
const avatar = (name: string) => `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(name)}`;

let counter = 0;
const id = (kind: string) => `mock_${kind}_${++counter}`;

async function insert<T>(table: any, rows: T[]) {
  for (let i = 0; i < rows.length; i += 400) {
    await db.insert(table).values(rows.slice(i, i + 400) as any);
  }
}

// name, role
const TEAM = [
  ["Maya Chen", "admin"],
  ["Tomás Ribeiro", "member"],
  ["Aisha Bello", "member"],
  ["Jonas Weber", "member"],
  ["Priya Nair", "viewer"],
] as const;

const FIRST = ["Liam", "Olivia", "Noah", "Emma", "Sofia", "Mateo", "Yuki", "Amara", "Elena", "Kofi", "Ines", "Ravi", "Hana", "Lucas", "Zara", "Omar", "Freya", "Diego", "Nia", "Arjun", "Clara", "Sven", "Leila", "Marcus"];
const LAST = ["Okafor", "Lindqvist", "Moreau", "Tanaka", "Silva", "Novak", "Haddad", "Kowalski", "Mensah", "Fischer", "Rossi", "Patel", "Nguyen", "Byrne", "Kaya", "Santos"];
const DOMAINS = ["example.com", "example.org", "example.net"];

const TAGS = [
  ["Performance", "#f59e0b"],
  ["Mobile", "#3b82f6"],
  ["API", "#8b5cf6"],
  ["Integrations", "#10b981"],
  ["Analytics", "#06b6d4"],
  ["Billing", "#ec4899"],
  ["Accessibility", "#84cc16"],
  ["Onboarding", "#f97316"],
] as const;

// "Title | description | tag, tag"
const FEATURES = `
Dark mode for the whole dashboard|Working late with a bright screen is painful. A theme that follows the system setting would help a lot.|UI, Design
Keyboard shortcuts for common actions|I triage dozens of items a day and want to move, assign and close without touching the mouse.|UI
Slack notifications for new requests|Post new requests into a channel of our choice so the team sees them without opening the app.|Integrations
Export everything to CSV|We need to pull requests and votes into our own spreadsheets for quarterly planning.|Analytics
Public API for creating requests|Our support tool should be able to file a request on behalf of a customer.|API
Single sign-on with SAML|Our security team will not approve the rollout without SSO.|Security
Weekly email digest|A Monday summary of new requests, top voted items and what shipped last week.|Support
Merge duplicate requests in bulk|We often get five versions of the same idea. Let us select them and merge in one go.|UI
Custom fields on the submission form|We want to ask for plan type and company size when someone files a request.|Onboarding
Zapier integration|Connect feedback to the hundreds of tools we already use without writing code.|Integrations, API
Mobile app for triaging on the go|Even a simple app with push notifications for comments would be enough.|Mobile
Saved filters|Let me name a filter combination and get back to it from the sidebar.|UI
Private boards for enterprise customers|Some customers want to see only their own feedback.|Security
Markdown support in comments|Code blocks and lists would make bug discussions much easier to read.|UI
Assign requests to teammates|We need a clear owner for every item that is in progress.|UI
Revenue impact on each request|Show the total MRR of everyone who voted so we can prioritise properly.|Analytics, Billing
Two-way Linear sync|When an issue moves in Linear the status here should follow.|Integrations
Jira integration|Create a Jira ticket from a request and keep the two linked.|Integrations
Translate the public portal|Half of our users prefer Spanish or German.|Accessibility
Better search with typo tolerance|Searching for "notifcation" should still find notification requests.|Performance
Image annotations on attachments|Being able to draw on a screenshot would save a lot of back and forth.|Design
Roadmap timeline view|A quarter by quarter view would be easier to show to leadership than columns.|Design
Subscribe to a request without voting|I want updates on some items without saying I need them.|Support
Scheduled changelog posts|Write release notes on Friday and have them go out on Tuesday morning.|UI
Custom status names|"Planned" does not match how we talk. Let us rename and recolour statuses.|Design
Webhooks for status changes|Trigger our own automations whenever something ships.|API
Guest voting with email verification|Reduce spam but do not force people to create an account.|Security, Onboarding
Widget launcher position setting|The launcher covers our chat button. Let us move it to the left.|UI, Design
Embed the roadmap on our marketing site|An iframe or script tag that matches our styling.|Design, API
Audit log for admins|We need to know who changed a status or deleted a comment.|Security
Priority scoring with RICE|Score requests on reach, impact, confidence and effort inside the app.|Analytics
Internal notes with mentions|Keep team discussion next to the request but hidden from customers.|UI
Bulk tag editing|Select twenty items and add a tag to all of them.|UI
Auto-close stale requests|Items with no activity for a year should be closed with a polite note.|Support
Notify voters when something ships|Closing the loop automatically would be the single best feature.|Support
Custom domain for the help center|help.ourcompany.com instead of a subdomain.|Onboarding
RSS feed for the changelog|Some of our users still live in their feed reader.|API
Role for read-only stakeholders|Sales should be able to look but not change anything.|Security
Import from a spreadsheet|We have three years of feedback in a sheet and want to bring it in.|Onboarding
Segments based on user attributes|Filter requests to those voted on by paying customers in Europe.|Analytics
Comment reactions with emoji|A thumbs up is often enough, no need for a "+1" reply.|UI
Screen recording in the widget|Let users record the problem instead of describing it.|Design, Mobile
Due dates on roadmap items|Internal target dates, hidden from the public view.|UI
Product areas|Group requests by the part of the product they touch.|UI
AI summaries of long threads|Catching up on forty comments takes too long.|Performance
Duplicate suggestions while typing|Show similar requests before someone submits a new one.|Onboarding
Passkey sign-in on the portal|Faster than waiting for a code by email.|Security
High contrast theme|The light grey text is hard to read for some of our team.|Accessibility
Changelog categories with filtering|Readers should be able to see only fixes or only new features.|UI
Activity digest per teammate|A view of what each person triaged this week.|Analytics
GraphQL endpoint|We would rather fetch exactly the fields we need.|API
Microsoft Teams integration|Same as the Slack request, but we are a Teams company.|Integrations
Invoice history download|Finance asks for these every month.|Billing
Annual billing discount|We would happily pay yearly for a lower price.|Billing
Onboarding checklist for new workspaces|A short list of first steps would have saved us an afternoon.|Onboarding
Faster loading for large boards|A board with a thousand requests takes a while to scroll.|Performance
Drag and drop on the roadmap|Move cards between columns directly.|UI, Design
Pin an official reply|The answer should sit at the top instead of being buried.|Support
Follow a tag|Tell me whenever something new is tagged Security.|Support
Vote limits per user|Give each person ten votes so they have to choose.|Analytics
`;

const BUGS = `
Upload fails for images over 5MB|The spinner runs forever and no error is shown.|Performance
Email notifications arrive twice|Every reply sends me two identical emails a few seconds apart.|Support
Safari cuts off the comment box|On Safari 17 the submit button sits below the visible area.|UI
Search ignores accented characters|Searching "Tomas" does not find "Tomás".|Accessibility
Vote count flickers after clicking|The number goes up, back down, then up again.|UI
Sorting by oldest shows newest first|The order is reversed on the requests page.|UI
Login loop on custom domain|After signing in I land back on the login screen.|Security
Widget overlaps cookie banner|The launcher sits on top of the accept button on small screens.|Mobile, UI
Dates show in the wrong timezone|Comments from this morning are labelled yesterday.|UI
Pasting from Google Docs keeps styles|The editor brings over fonts and colours that look broken.|Design
Back button loses filters|Opening a request and going back resets the whole list.|UI
Slow dashboard on first load|It takes six seconds before anything appears.|Performance
Avatar upload rotates photos|Pictures taken on a phone appear sideways.|Mobile
Mentions dropdown goes off screen|Near the bottom of the page the list cannot be reached.|UI
CSV export missing tags column|Tags are visible in the app but not in the file.|Analytics
Password reset link expires instantly|Clicking the link a minute after receiving it says it is invalid.|Security
Keyboard focus trapped in dialog|Tab never reaches the close button.|Accessibility
Changelog cover image is stretched|Wide images are squashed on the public page.|Design
Unread badge never clears|I have opened every notification and it still says 3.|Support
Markdown tables render as plain text|Pipes and dashes show up in the published article.|UI
Invite email goes to spam|Two teammates found it in junk after a day.|Onboarding
Status filter counts are off by one|The sidebar says 12 but there are 11 items.|Analytics
Emoji breaks the request URL|A title starting with an emoji gives a page not found.|API
Scrolling jumps when comments load|The page leaps down while I am reading.|Performance
API returns 500 for empty title|Should be a validation error with a helpful message.|API
Dark mode shows white flash|Every navigation flashes white for a split second.|Design
Android keyboard hides the input|The text field is covered while typing in the widget.|Mobile
Duplicate merge lost an attachment|The screenshot from the source request is gone.|Support
Billing page shows the old plan|We upgraded yesterday and it still says Free.|Billing
Screen reader skips vote button|It is announced as an unlabelled button.|Accessibility
`;

const parse = (block: string) =>
  block.trim().split("\n").map((line) => {
    const [title, description, tags] = line.split("|") as [string, string, string];
    return { title, description, tags: tags.split(",").map((t) => t.trim()) };
  });

const FOLLOW_UPS = [
  "This comes up on almost every customer call.",
  "We have a workaround for now but it costs us a few hours a week.",
  "Two other teams here asked for the same thing.",
  "Happy to jump on a call and show how we would use it.",
  "Not urgent, but it would make a real difference.",
  "This is blocking our rollout to the rest of the company.",
];

const USER_COMMENTS = [
  "Big +1 from us. We hit this every week.",
  "Is there any timeline for this?",
  "We would upgrade for this.",
  "I can reproduce it on both Chrome and Firefox.",
  "A workaround that helped us: refresh the page and try again.",
  "Would love this to work on mobile as well.",
  "This is the only thing stopping us from moving the whole team over.",
  "Thanks for picking this up!",
  "For us the important part is being able to do it in bulk.",
  "Happens to me too, mostly on Monday mornings for some reason.",
  "Any chance this could be configurable per board?",
  "Just tried the latest release and it is much better already.",
];
const TEAM_COMMENTS = [
  "Thanks for the detail, this helps a lot. We are looking into it.",
  "We have added this to the plan for next month.",
  "Could you share which browser and version you are on?",
  "Good news: the first version is in progress now.",
  "This shipped today. Let us know how it works for you.",
  "We can see it on our side. A fix is on the way.",
  "Can you tell us a bit more about your workflow here?",
];
const INTERNAL_NOTES = [
  "Three enterprise accounts voted on this. Worth bumping.",
  "Rough estimate is a week, mostly on the API side.",
  "Related to the work planned for the editor. Let's do both together.",
  "Customer mentioned this on the renewal call.",
  "Not a priority until the billing changes are out.",
];

// title, days ago, tag names, body bullets
const RELEASES: [string, number, string[], string[]][] = [
  ["Saved filters are here", 4, ["New"], ["Name any filter combination and reopen it from the sidebar", "Share a filter with your team by copying the link"]],
  ["Faster boards and smoother scrolling", 11, ["Improvement"], ["Large boards now load in under a second", "Comments no longer shift the page while loading"]],
  ["Passkeys on the public portal", 19, ["New", "Security"], ["Sign in with your fingerprint or face", "Existing email codes keep working"]],
  ["Fixes for uploads and notifications", 27, ["Fix"], ["Images up to 10MB upload reliably", "Replies now send one email instead of two"]],
  ["Slack notifications", 36, ["New", "Integration"], ["Send new requests to any channel", "Pick which boards post where"]],
  ["A calmer dark mode", 44, ["Improvement"], ["Better contrast across every page", "No more white flash between pages"]],
  ["Emoji reactions on comments", 53, ["New"], ["React without writing a reply", "See who reacted by hovering"]],
  ["Webhooks for status changes", 62, ["New", "Integration"], ["Get a signed request whenever a status changes", "Retries are automatic"]],
  ["Editor polish", 71, ["Improvement"], ["Clean pasting from Google Docs", "Tables and code blocks render correctly"]],
  ["Help center launch", 83, ["New"], ["Write articles and group them into collections", "Readers can search and rate every article"]],
  ["Merge duplicate requests", 96, ["New"], ["Combine votes and comments into one request", "Old links keep working"]],
  ["Accessibility improvements", 110, ["Improvement", "Fix"], ["Every button is labelled for screen readers", "Dialogs can be closed with the keyboard"]],
  ["Security hardening", 128, ["Security"], ["Rate limits on sign-in", "Session list with one click sign out"]],
  ["Custom domains", 146, ["New"], ["Serve your portal from your own address", "Certificates are issued automatically"]],
  ["Internal notes", 165, ["New"], ["Discuss requests privately with your team", "Mention teammates to notify them"]],
];
const CHANGELOG_TAGS = ["New", "Improvement", "Fix", "Integration", "Security"];

/** Plain Tiptap document: an intro, a heading and a bullet list. */
function changelogDoc(intro: string, bullets: string[]) {
  const text = (value: string) => [{ type: "text", text: value }];
  return {
    type: "doc",
    content: [
      { type: "paragraph", content: text(intro) },
      { type: "heading", attrs: { level: 2 }, content: text("What changed") },
      {
        type: "bulletList",
        content: bullets.map((b) => ({ type: "listItem", content: [{ type: "paragraph", content: text(b) }] })),
      },
      { type: "paragraph", content: text("Tell us what you think on the feedback board.") },
    ],
  };
}

async function clean(workspaceId: string) {
  await db.delete(activityLog).where(and(eq(activityLog.workspaceId, workspaceId), like(activityLog.id, "mock\\_%")));
  await db.delete(changelogEntry).where(like(changelogEntry.id, "mock\\_%"));
  await db.delete(post).where(like(post.id, "mock\\_%"));
  await db.delete(tag).where(and(eq(tag.workspaceId, workspaceId), like(tag.id, "mock\\_%")));
  await db.delete(widgetUser).where(and(eq(widgetUser.workspaceId, workspaceId), like(widgetUser.id, "mock\\_%")));
  await db.delete(workspaceInvite).where(like(workspaceInvite.id, "mock\\_%"));
  await db.delete(user).where(like(user.id, "mock\\_%"));
  const boards = await db.select().from(board).where(eq(board.workspaceId, workspaceId));
  for (const b of boards) {
    const kept = b.changelogTags.filter((t) => !t.id.startsWith("mock_"));
    if (kept.length !== b.changelogTags.length) {
      await db.update(board).set({ changelogTags: kept }).where(eq(board.id, b.id));
    }
  }
  await db.delete(helpArticle).where(
    and(eq(helpArticle.workspaceId, workspaceId), inArray(helpArticle.slug, ARTICLES.map((a) => a.slug))),
  );
  await db.delete(helpCollection).where(
    and(eq(helpCollection.workspaceId, workspaceId), inArray(helpCollection.slug, COLLECTIONS.map((c) => c.slug))),
  );
  // Search stats have no article to cascade from, so the workspace's are all cleared.
  await db.delete(helpSearchDaily).where(eq(helpSearchDaily.workspaceId, workspaceId));
  console.log("Removed mock data.");
}

async function main() {
  const workspaceId = process.argv[2];
  if (!workspaceId) throw new Error("Usage: bun scripts/workspace/mock.ts <workspaceId> [--clean]");
  const [ws] = await db.select().from(workspace).where(eq(workspace.id, workspaceId)).limit(1);
  if (!ws) throw new Error(`Workspace ${workspaceId} not found`);
  if (process.argv.includes("--clean")) return clean(ws.id);

  const boards = await db.select().from(board).where(eq(board.workspaceId, ws.id));
  const featureBoard = boards.find((b) => b.slug === "features");
  const bugBoard = boards.find((b) => b.slug === "bugs");
  const changelogBoard = boards.find((b) => b.systemType === "changelog");
  if (!featureBoard || !bugBoard || !changelogBoard) throw new Error("Expected features, bugs and changelog boards");
  const [existing] = await db.select({ id: widgetUser.id }).from(widgetUser)
    .where(and(eq(widgetUser.workspaceId, ws.id), like(widgetUser.id, "mock\\_%"))).limit(1);
  if (existing) throw new Error("Mock data is already there. Run with --clean first.");
  const [owner] = await db.select().from(user).where(eq(user.id, ws.ownerId)).limit(1);

  // People
  const team = TEAM.map(([name, role]) => ({ id: id("user"), name, role, email: `${slugify(name)}@example.com`, image: avatar(name) }));
  await insert(user, team.map((m) => ({
    id: m.id, name: m.name, email: m.email, emailVerified: true, image: m.image,
    createdAt: daysAgo(int(120, 200)), updatedAt: new Date(NOW),
  })));
  await insert(workspaceMember, team.map((m) => {
    const admin = m.role === "admin";
    const joinedAt = daysAgo(int(60, 180));
    return {
      id: id("member"), workspaceId: ws.id, userId: m.id, role: m.role, invitedBy: ws.ownerId,
      invitedAt: joinedAt, joinedAt, createdAt: joinedAt,
      permissions: {
        canManageWorkspace: admin, canManageBilling: false, canManageMembers: admin,
        canManageBoards: admin, canModerateAllBoards: m.role !== "viewer", canConfigureBranding: admin,
      },
    };
  }));
  await insert(workspaceInvite, ["sam.ortiz", "nora.klein", "ben.adeyemi"].map((handle, i) => ({
    id: id("invite"), workspaceId: ws.id, email: `${handle}@example.com`, role: i === 2 ? "viewer" : "member",
    invitedBy: ws.ownerId, token: crypto.randomUUID(), expiresAt: daysAgo(-14), createdAt: daysAgo(i + 1),
  })));

  const customers = Array.from({ length: 160 }, (_, i) => {
    const name = `${FIRST[i % FIRST.length]} ${LAST[(i * 7 + Math.floor(i / FIRST.length)) % LAST.length]}`;
    return {
      id: id("wu"), workspaceId: ws.id, externalId: `mock-${i + 1}`,
      email: `${slugify(name)}${i}@${pick(DOMAINS)}`, name, image: avatar(`${name}${i}`),
      createdAt: daysAgo(int(5, 190)),
    };
  });
  await insert(widgetUser, customers);

  // Tags
  const oldTags = await db.select().from(tag).where(eq(tag.workspaceId, ws.id));
  const newTags = TAGS.filter(([name]) => !oldTags.some((t) => t.slug === slugify(name)))
    .map(([name, color]) => ({ id: id("tag"), workspaceId: ws.id, name, slug: slugify(name), color }));
  await insert(tag, newTags);
  const tagId = new Map([...oldTags, ...newTags].map((t) => [t.name, t.id]));

  const activity: (typeof activityLog.$inferInsert)[] = [];
  const log = (entry: Omit<typeof activityLog.$inferInsert, "id" | "workspaceId">) =>
    activity.push({ id: id("act"), workspaceId: ws.id, ...entry });
  for (const t of newTags) {
    log({ userId: ws.ownerId, action: "tag_created", actionType: "create", entity: "tag", entityId: t.id, title: t.name, createdAt: daysAgo(int(150, 180)) });
  }

  // Requests
  const items = [
    ...parse(FEATURES).map((p) => ({ ...p, boardId: featureBoard.id, bug: false })),
    ...parse(BUGS).map((p) => ({ ...p, boardId: bugBoard.id, bug: true })),
  ];
  const shuffled = sample(items, items.length);
  const statuses: [string, number][] = [["pending", 0.25], ["review", 0.14], ["planned", 0.2], ["progress", 0.14], ["completed", 0.21], ["closed", 0.06]];
  const status = () => {
    let r = rand();
    for (const [name, weight] of statuses) if ((r -= weight) <= 0) return name;
    return "pending";
  };

  const posts = shuffled.map((item, i) => {
    // Spread over six months, with about a quarter in the last 30 days.
    const age = i < shuffled.length * 0.25 ? rand() * 29 : 30 + rand() * 150;
    const createdAt = daysAgo(age);
    const roadmapStatus = age < 3 ? "pending" : status();
    const roll = rand();
    const author = roll < 0.68 ? "customer" : roll < 0.82 ? "team" : "guest";
    const customer = pick(customers);
    const member = pick(team);
    const slug = `${slugify(item.title)}-m${i}`;
    return {
      id: id("post"),
      boardId: item.boardId,
      title: item.title,
      content: `${item.description}\n\n${pick(FOLLOW_UPS)}`,
      slug,
      authorId: author === "team" ? member.id : null,
      widgetUserId: author === "customer" ? customer.id : null,
      isAnonymous: author === "guest",
      metadata: author === "guest" ? { fingerprint: `mock_fp_author_${i}` } : null,
      source: (author === "team" ? "board" : chance(0.5) ? "widget" : "board") as "board" | "widget",
      status: "published" as "published" | "pending_approval" | "archived",
      roadmapStatus,
      upvotes: 0,
      commentCount: 0,
      isPinned: false,
      isFeatured: false,
      isLocked: false,
      snoozedUntil: null as Date | null,
      duplicateOfId: null as string | null,
      publishedAt: createdAt,
      createdAt,
      updatedAt: chance(0.55) ? between(createdAt) : createdAt,
      tags: item.tags.concat(item.bug ? ["Bugs"] : []),
    };
  });
  const recent = [...posts].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  for (const p of recent.slice(0, 4)) p.status = "pending_approval";
  for (const p of sample(recent.slice(4), 2)) p.isPinned = true;
  for (const p of sample(posts, 6)) p.isFeatured = true;
  for (const p of sample(posts.filter((p) => p.roadmapStatus === "closed"), 3)) p.isLocked = true;
  for (const p of sample(posts.filter((p) => p.roadmapStatus === "planned" && !p.isPinned), 3)) p.snoozedUntil = daysAgo(-int(7, 40));

  // Three duplicates merged into another request
  const published = posts.filter((p) => p.status === "published");
  const merged = sample(published.filter((p) => !p.isPinned), 3);
  const targets = sample(published.filter((p) => !merged.includes(p)), 3);

  // Votes
  const votes: (typeof vote.$inferInsert)[] = [];
  const people = [
    ...customers.map((c) => ({ widgetUserId: c.id })),
    ...team.map((m) => ({ userId: m.id })),
    ...Array.from({ length: 25 }, (_, i) => ({ fingerprint: `mock_fp_${i}` })),
  ];
  for (const p of published) {
    if (merged.includes(p)) continue;
    const count = Math.max(1, Math.floor(Math.pow(rand(), 2.6) * 110));
    const voters: { userId?: string; widgetUserId?: string; fingerprint?: string }[] = sample(people, count);
    if (chance(0.15)) voters.push({ userId: ws.ownerId });
    for (const voter of voters) {
      const at = between(p.createdAt);
      votes.push({ id: id("vote"), postId: p.id, type: "upvote", ...voter, createdAt: at, updatedAt: at });
    }
    p.upvotes = voters.length;
  }

  // Comments, replies and internal notes
  const comments: (typeof comment.$inferInsert & { id: string; replyCount: number })[] = [];
  const addComment = (p: (typeof posts)[number], parent: (typeof comments)[number] | null, internal: boolean) => {
    const byTeam = internal || chance(0.28);
    const member = pick(team.filter((m) => m.role !== "viewer"));
    const customer = pick(customers);
    const createdAt = between(parent?.createdAt ?? p.createdAt);
    const row = {
      id: id("comment"),
      postId: p.id,
      parentId: parent?.id ?? null,
      depth: parent ? (parent.depth ?? 0) + 1 : 0,
      content: internal ? pick(INTERNAL_NOTES) : byTeam ? pick(TEAM_COMMENTS) : pick(USER_COMMENTS),
      authorId: byTeam ? member.id : null,
      widgetUserId: byTeam ? null : customer.id,
      authorName: byTeam ? member.name : customer.name,
      isInternal: internal || Boolean(parent?.isInternal),
      upvotes: 0,
      replyCount: 0,
      isPinned: false,
      createdAt,
      updatedAt: createdAt,
    };
    if (parent) parent.replyCount++;
    comments.push(row);
    p.commentCount++;
    if (createdAt > p.updatedAt) p.updatedAt = createdAt;
    return row;
  };
  for (const p of published) {
    if (merged.includes(p)) continue;
    const roots = Math.floor(Math.pow(rand(), 1.4) * 8);
    for (let i = 0; i < roots; i++) {
      const root = addComment(p, null, chance(0.1));
      if (!chance(0.35)) continue;
      const reply = addComment(p, root, false);
      if (chance(0.3)) addComment(p, reply, false);
    }
  }
  for (const c of sample(comments.filter((c) => c.authorId && !c.parentId && !c.isInternal), 8)) c.isPinned = true;

  const reactions: (typeof commentReaction.$inferInsert)[] = [];
  const emoji: (typeof commentEmojiReaction.$inferInsert)[] = [];
  for (const c of comments) {
    if (chance(0.45)) {
      const voters = sample(customers, int(1, 12));
      c.upvotes = voters.length;
      for (const v of voters) {
        reactions.push({ id: id("reaction"), commentId: c.id, widgetUserId: v.id, type: "upvote", createdAt: between(c.createdAt!) });
      }
    }
    if (chance(0.2)) {
      for (const symbol of sample(["👍", "❤️", "🎉", "👀", "🚀"], int(1, 3))) {
        for (const m of sample(team, int(1, 3))) {
          emoji.push({ id: id("emoji"), commentId: c.id, userId: m.id, emoji: symbol, createdAt: between(c.createdAt!) });
        }
      }
    }
  }

  // Notifications: teammates mentioning the owner
  const mentions: (typeof commentMention.$inferInsert)[] = [];
  sample(published.filter((p) => !merged.includes(p)), 7).forEach((p, i) => {
    const row = addComment(p, null, true);
    const member = team[i % 4]!;
    Object.assign(row, {
      authorId: member.id, authorName: member.name, widgetUserId: null,
      content: `@${owner!.name} ${pick(["can you take a look at this one?", "should we pull this into the next cycle?", "this customer is asking for an update.", "I think this is ready to ship."])}`,
      metadata: { mentions: [owner!.name] },
      createdAt: daysAgo(i * 1.3 + 0.1),
    });
    mentions.push({ id: id("mention"), commentId: row.id, mentionedUserId: ws.ownerId, mentionedBy: member.id, isRead: i > 3, createdAt: row.createdAt });
  });

  const insertPosts = posts.map(({ tags: _tags, ...row }) => row);
  await insert(post, insertPosts);
  for (const [i, source] of merged.entries()) {
    await db.update(post).set({ status: "archived", duplicateOfId: targets[i]!.id }).where(eq(post.id, source.id));
  }
  await insert(postMerge, merged.map((source, i) => ({
    id: id("merge"), sourcePostId: source.id, targetPostId: targets[i]!.id, mergedBy: ws.ownerId,
    mergeType: "merge_into" as const, reason: "Same request", createdAt: between(source.createdAt),
  })));
  await insert(postTag, posts.flatMap((p) =>
    [...new Set(p.tags.map((name) => tagId.get(name)).filter(Boolean) as string[])]
      .map((t) => ({ id: id("posttag"), postId: p.id, tagId: t, createdAt: p.createdAt })),
  ));
  await insert(vote, votes);
  for (const depth of [0, 1, 2]) await insert(comment, comments.filter((c) => c.depth === depth));
  await insert(commentReaction, reactions);
  await insert(commentEmojiReaction, emoji);
  await insert(commentMention, mentions);
  await insert(postUpdate, sample(published.filter((p) => p.roadmapStatus === "progress" || p.roadmapStatus === "completed"), 14).map((p) => ({
    id: id("update"), postId: p.id, authorId: pick(team).id, createdAt: between(p.createdAt),
    title: p.roadmapStatus === "completed" ? "Shipped" : "Work has started",
    content: p.roadmapStatus === "completed" ? "This is live for everyone now." : "We are building the first version and will share it soon.",
  })));

  // Moderation queue
  const reasons = ["spam", "off_topic", "inappropriate", "other"] as const;
  await insert(postReport, sample(published, 6).map((p, i) => ({
    id: id("report"), postId: p.id, reportedBy: team[i % team.length]!.id, reason: pick(reasons),
    description: "Please review this one.", status: i < 4 ? ("pending" as const) : ("resolved" as const), createdAt: between(p.createdAt),
  })));
  await insert(commentReport, sample(comments.filter((c) => !c.isInternal), 5).map((c, i) => ({
    id: id("report"), commentId: c.id, reportedBy: team[i % team.length]!.id, reason: pick(reasons),
    description: "Looks out of place.", status: i < 3 ? ("pending" as const) : ("dismissed" as const), createdAt: between(c.createdAt!),
  })));

  // Changelog
  const changelogTags = CHANGELOG_TAGS
    .filter((name) => !changelogBoard.changelogTags.some((t) => t.slug === slugify(name)))
    .map((name) => ({ id: id("cltag"), name, slug: slugify(name) }));
  const allChangelogTags = [...changelogBoard.changelogTags, ...changelogTags];
  await db.update(board).set({ changelogTags: allChangelogTags }).where(eq(board.id, changelogBoard.id));
  const tagIds = (names: string[]) => names.flatMap((n) => allChangelogTags.find((t) => t.name === n)?.id ?? []);
  const completed = published.filter((p) => p.roadmapStatus === "completed" && !merged.includes(p));
  const authors = [ws.ownerId, ...team.slice(0, 4).map((m) => m.id)];

  const entry = (title: string, names: string[], bullets: string[], state: "published" | "draft", at: Date, scheduledAt: Date | null = null) => {
    const authorId = pick(authors);
    return {
      id: id("changelog"), boardId: changelogBoard.id, title, slug: slugify(title),
      summary: bullets[0]!, content: changelogDoc(`${title}. Here is what is new in this release.`, bullets),
      authorId, authorIds: chance(0.3) ? [...new Set([authorId, pick(authors)])] : [authorId],
      status: state, tags: tagIds(names), relatedPostIds: sample(completed, int(0, 3)).map((p) => p.id),
      publishedAt: state === "published" ? at : null, scheduledAt, createdAt: at, updatedAt: at,
    };
  };
  const entries = [
    ...RELEASES.map(([title, age, names, bullets]) => entry(title, names, bullets, "published", daysAgo(age))),
    entry("Priority scoring preview", ["New"], ["Score requests on reach, impact and effort", "Sort any board by score"], "draft", daysAgo(2)),
    entry("Teams integration", ["Integration"], ["Post new requests into Microsoft Teams"], "draft", daysAgo(1)),
    entry("Weekly digest emails", ["New"], ["A Monday summary of new requests and releases"], "draft", daysAgo(0.5), daysAgo(-21)),
  ];
  await insert(changelogEntry, entries);
  await insert(changelogMention, entries.slice(-3, -1).map((e, i) => ({
    id: id("clmention"), entryId: e.id, mentionedUserId: ws.ownerId, mentionedBy: team[i]!.id, isRead: i > 0, createdAt: e.createdAt,
  })));

  // Activity
  for (const p of published) {
    const meta = { boardId: p.boardId, roadmapStatus: p.roadmapStatus, slug: p.slug };
    const base = { entity: "post", entityId: p.id, title: p.title };
    if (p.authorId) log({ ...base, userId: p.authorId, action: "post_created", actionType: "create", metadata: meta, createdAt: p.createdAt });
    if (p.roadmapStatus !== "pending") {
      log({
        ...base, userId: pick(authors), action: "post_meta_updated", actionType: "update",
        metadata: { ...meta, fromStatus: "pending", toStatus: p.roadmapStatus }, createdAt: between(p.createdAt),
      });
    }
  }
  for (const c of comments.filter((c) => c.authorId)) {
    const p = posts.find((p) => p.id === c.postId)!;
    log({
      userId: c.authorId, action: "comment_created", actionType: "create", entity: "comment", entityId: c.id,
      title: p.title, metadata: { postId: p.id, roadmapStatus: p.roadmapStatus, isInternal: c.isInternal }, createdAt: c.createdAt,
    });
  }
  for (const v of votes.filter((v) => v.userId && v.userId !== ws.ownerId)) {
    const p = posts.find((p) => p.id === v.postId)!;
    log({ userId: v.userId, action: "post_voted", actionType: "create", entity: "post", entityId: p.id, title: p.title, metadata: { roadmapStatus: p.roadmapStatus }, createdAt: v.createdAt });
  }
  for (const e of entries) {
    log({
      userId: e.authorId, action: e.status === "published" ? "changelog_entry_published" : "changelog_entry_created",
      actionType: e.status === "published" ? "update" : "create", entity: "changelog_entry", entityId: e.id, title: e.title,
      metadata: { status: e.status }, createdAt: e.createdAt,
    });
  }
  await insert(activityLog, activity);

  console.log(
    `Seeded "${ws.name}": ${team.length} teammates, 3 invites, ${customers.length} portal users, ${newTags.length} tags, ` +
      `${posts.length} requests, ${votes.length} votes, ${comments.length} comments, ${reactions.length + emoji.length} reactions, ` +
      `${entries.length} changelog entries, ${activity.length} activity items.`,
  );
}

await main();
