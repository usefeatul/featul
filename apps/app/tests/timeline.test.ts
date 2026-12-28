import { describe, expect, test } from "bun:test";

import { buildTimeline, threadReplies } from "../src/lib/request/timeline";
import type { CommentData } from "../src/types/comment";

const day = (n: number) => new Date(Date.UTC(2026, 0, n)).toISOString();

const comment = (id: string, n: number, extra: Partial<CommentData> = {}) =>
  ({
    id,
    createdAt: day(n),
    parentId: null,
    isPinned: false,
    isInternal: false,
    ...extra,
  }) as CommentData;

const event = (id: string, n: number, changes: object[] = [], kind = "updated") =>
  ({ id, createdAt: day(n), changes, kind }) as never;

const base = {
  comments: [] as CommentData[],
  items: [] as never[],
  hasMoreItems: false,
  filter: "all" as const,
  showAll: true,
  showEarlier: false,
};

const ids = (input: Partial<Parameters<typeof buildTimeline>[0]>) =>
  buildTimeline({ ...base, ...input }).map((entry) => entry.id);

describe("buildTimeline", () => {
  test("interleaves comments and activity, newest first", () => {
    expect(
      ids({
        comments: [comment("old", 1), comment("new", 5)],
        items: [event("b", 3), event("a", 2)],
      }),
    ).toEqual(["new", "b-0", "a-0", "old"]);
  });

  test("keeps pinned comments on top", () => {
    expect(
      ids({
        comments: [comment("pinned", 1, { isPinned: true }), comment("new", 5)],
        items: [event("a", 3)],
      }),
    ).toEqual(["pinned", "new", "a-0"]);
  });

  test("hides minor edits but keeps status changes, merges and creation", () => {
    const items = [
      event("mixed", 4, [
        { kind: "status", before: "planned", after: "progress" },
        { kind: "pinned", enabled: true },
      ], "status"),
      event("merge", 3, [{ kind: "merge", title: "Night theme" }], "merge"),
      event("tags", 2, [{ kind: "tags", added: [], removed: [] }], "tags"),
      event("made", 1, [], "created"),
    ];
    expect(ids({ items, showAll: false })).toEqual([
      "mixed-0",
      "merge-0",
      "made-0",
    ]);
    expect(ids({ items })).toHaveLength(5);
  });

  test("filters by what was asked for", () => {
    const comments = [
      comment("public", 3),
      comment("team", 2, { isInternal: true }),
    ];
    const items = [event("a", 1)];
    expect(ids({ comments, items, filter: "comments" })).toEqual(["public", "team"]);
    expect(ids({ comments, items, filter: "internal" })).toEqual(["team"]);
    expect(ids({ comments, items, filter: "changes" })).toEqual(["a-0"]);
  });

  test("holds back comments older than the loaded activity", () => {
    const comments = [comment("new", 5), comment("old", 1)];
    const items = [event("a", 3)];
    expect(ids({ comments, items, hasMoreItems: true })).toEqual(["new", "a-0"]);
    expect(ids({ comments, items, hasMoreItems: true, filter: "comments" })).toEqual(["new", "old"]);
  });

  test("folds older threads into one row that counts their replies", () => {
    const comments = [
      ...[1, 2, 3, 4, 5, 6, 7].map((n) => comment(`c${n}`, n + 1)),
      comment("reply", 9, { parentId: "c1" }),
    ];
    const entries = buildTimeline({ ...base, comments, items: [event("made", 1)] });
    expect(entries.map((entry) => entry.id)).toEqual([
      "c7", "c6", "c5", "c4", "c3", "earlier", "made-0",
    ]);
    expect(entries[5]).toMatchObject({ count: 3 });
    expect(ids({ comments, showEarlier: true })).toHaveLength(7);
  });
});

test("threadReplies collects nested replies in the order they were written", () => {
  const comments = [
    comment("root", 1),
    comment("second", 4, { parentId: "root" }),
    comment("first", 2, { parentId: "root" }),
    comment("nested", 3, { parentId: "first" }),
    comment("other", 5),
  ];
  expect(threadReplies(comments, "root").map((reply) => reply.id)).toEqual([
    "first",
    "nested",
    "second",
  ]);
});
