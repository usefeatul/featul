import { describe, expect, test } from "bun:test";

import { activityHref, describeActivity } from "../src/lib/member/feed";
import { buildHeatmap, countByDay } from "../src/lib/member/heatmap";
import { memberPosition, orderMembers, parseMemberView, visibleInvites } from "../src/lib/member/view";
import type { ActivityItem } from "../src/types/activity";
import type { Invite, Member } from "../src/types/team";

const member = (userId: string, role: Member["role"], day: number, extra: Partial<Member> = {}): Member => ({
  userId,
  role,
  name: userId,
  joinedAt: new Date(Date.UTC(2026, 0, day)),
  ...extra,
});

const people = [
  member("vera", "viewer", 1),
  member("mo", "member", 3),
  member("ana", "member", 4),
  member("owner", "admin", 9, { isOwner: true }),
  member("adam", "admin", 2),
];

const ids = (list: Member[]) => list.map((entry) => entry.userId);

describe("member table order", () => {
  test("groups by role, the owner first among admins", () => {
    expect(ids(orderMembers(people, parseMemberView({}), {}))).toEqual(["owner", "adam", "mo", "ana", "vera"]);
  });

  test("filters by group and sorts inside it", () => {
    expect(ids(orderMembers(people, parseMemberView({ role: "member", sort: "name" }), {}))).toEqual(["ana", "mo"]);
    const counts = { ana: { posts: 5, comments: 0, upvotes: 0 } };
    expect(ids(orderMembers(people, parseMemberView({ role: "member", sort: "requests" }), counts))).toEqual(["ana", "mo"]);
  });

  test("ignores filter and sort values it does not know", () => {
    expect(parseMemberView({ role: "owner", sort: "nope" })).toEqual({ group: undefined, sort: "joined" });
  });

  test("shows invites only unfiltered or under Invited", () => {
    const invites = [{ id: "1" } as Invite];
    expect(visibleInvites(invites, parseMemberView({}))).toHaveLength(1);
    expect(visibleInvites(invites, parseMemberView({ role: "invited" }))).toHaveLength(1);
    expect(visibleInvites(invites, parseMemberView({ role: "admin" }))).toHaveLength(0);
  });

  test("counts position within a group", () => {
    const ordered = orderMembers(people, parseMemberView({}), {});
    expect(memberPosition(ordered, 3)).toBe("2 of 2 in Members");
    expect(memberPosition(ordered, -1)).toBeUndefined();
  });
});

const item = (type: string, extra: Partial<ActivityItem> = {}) =>
  ({ id: "a", type, entity: "post", title: "Dark mode", metadata: {}, ...extra }) as ActivityItem;

const post = { slug: "dark-mode", title: "Dark mode", upvotes: 3, status: "planned", boardName: "Ideas", boardSlug: "ideas" };

describe("member activity log", () => {
  test("says where a request moved", () => {
    const entry = describeActivity(item("post_updated", { metadata: { fromStatus: "pending", toStatus: "planned" } }));
    expect(entry).toMatchObject({ verb: "moved", subject: "Dark mode", after: "to Planned" });
  });

  test("lists the tags added and removed", () => {
    const added = item("post_meta_updated", { metadata: { hasTagsChange: true, addedTags: [{ name: "UI" }] } });
    expect(describeActivity(added)).toMatchObject({ verb: "tagged", subject: "Dark mode", after: "as UI" });
    const removed = item("post_meta_updated", { metadata: { hasTagsChange: true, removedTags: [{ name: "UI" }] } });
    expect(describeActivity(removed).verb).toBe("removed UI from");
  });

  test("quotes a comment and links to its request", () => {
    const comment = item("comment_created", { entity: "comment", excerpt: "Yes please", post });
    expect(describeActivity(comment)).toMatchObject({ verb: "commented on", subject: "Dark mode", quote: "Yes please" });
    expect(activityHref(comment, "acme")).toBe("/workspaces/acme/requests/dark-mode");
  });

  test("names the board of a new request", () => {
    expect(describeActivity(item("post_created", { post }))).toMatchObject({ verb: "posted", after: "in Ideas" });
  });

  test("does not link to something deleted", () => {
    expect(activityHref(item("post_deleted"), "acme")).toBeUndefined();
    expect(activityHref(item("changelog_entry_deleted", { entity: "changelog_entry", entityId: "c1" }), "acme")).toBeUndefined();
  });
});

describe("member heatmap", () => {
  // A Wednesday.
  const today = new Date(2026, 11, 30, 15);
  const slot = (month: number, day: number, hour: number, count: number) => ({
    at: new Date(2026, month, day, hour).toISOString(),
    count,
  });

  test("adds a day's quarter hours together", () => {
    const days = countByDay([slot(11, 28, 1, 2), slot(11, 28, 23, 1), slot(11, 29, 0, 4)]);
    expect(days.get("2026-12-28")).toBe(3);
    expect(days.get("2026-12-29")).toBe(4);
  });

  test("ends with this week and leaves the days to come empty", () => {
    const heatmap = buildHeatmap(countByDay([slot(11, 30, 9, 1), slot(0, 2, 9, 7)]), 4, today);
    const last = heatmap.weeks.at(-1)!;
    expect(heatmap.weeks).toHaveLength(4);
    expect(last[0]!.key).toBe("2026-12-27");
    expect(last[3]!).toMatchObject({ key: "2026-12-30", count: 1, isFuture: false });
    expect(last[4]!.isFuture).toBe(true);
    // Only what falls inside the weeks shown is counted.
    expect(heatmap.total).toBe(1);
  });

  test("shades by count while days are quiet, then against the busiest", () => {
    const quiet = buildHeatmap(countByDay([slot(11, 28, 9, 2)]), 1, today);
    expect(quiet.weeks[0]![1]!.level).toBe(2);
    const busy = buildHeatmap(countByDay([slot(11, 28, 9, 40), slot(11, 29, 9, 1)]), 1, today);
    expect(busy.weeks[0]!.slice(1, 3).map((day) => day.level)).toEqual([4, 1]);
  });

  test("drops a month name with no room before the next", () => {
    const heatmap = buildHeatmap(new Map(), 9, today);
    expect(heatmap.months.map((month) => month.label)).toEqual(["Nov", "Dec"]);
  });
});
