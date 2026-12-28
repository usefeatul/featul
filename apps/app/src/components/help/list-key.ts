export type HelpListView = "all" | "published" | "drafts" | "collections";

/** Selection is remembered per view, so hidden rows never stay selected. */
export function helpListKey(slug: string, view: HelpListView) {
  return view === "all" ? `help-${slug}` : `help-${slug}-${view}`;
}
