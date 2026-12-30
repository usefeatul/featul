/** How the changelog table is grouped, filtered and sorted. Shared by the server query and the page. */
export const CHANGELOG_GROUPS = ["scheduled", "draft", "published"] as const;

export type ChangelogGroup = (typeof CHANGELOG_GROUPS)[number];

export const CHANGELOG_GROUP_LABELS: Record<ChangelogGroup, string> = {
  scheduled: "Scheduled",
  draft: "Drafts",
  published: "Published",
};

export type ChangelogSort = "newest" | "oldest" | "title";

export const CHANGELOG_SORT_LABELS: Record<ChangelogSort, string> = {
  newest: "Newest first",
  oldest: "Oldest first",
  title: "Title A to Z",
};

export type ChangelogView = {
  status?: ChangelogGroup;
  tag?: string;
  author?: string;
  sort: ChangelogSort;
};

export function parseChangelogView(params: Record<string, string | string[] | undefined>): ChangelogView {
  const one = (key: string) => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value) || undefined;
  };
  const status = one("status");
  const sort = one("sort");
  return {
    status: CHANGELOG_GROUPS.find((group) => group === status),
    tag: one("tag"),
    author: one("author"),
    sort: sort === "oldest" || sort === "title" ? sort : "newest",
  };
}

export function changelogGroupOf(entry: { status: "draft" | "published"; scheduledAt?: Date | string | null }): ChangelogGroup {
  if (entry.status === "published") return "published";
  return entry.scheduledAt ? "scheduled" : "draft";
}
