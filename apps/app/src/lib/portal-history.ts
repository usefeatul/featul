/**
 * Remembers whether the visitor reached the current portal page from another one in this tab,
 * so a back button can return them to exactly where they were (scroll, filters and all)
 * instead of opening the list fresh.
 */
let visits = 0;
let last = "";

/** Called by the portal header each time the path changes. */
export function notePortalPath(path: string) {
  if (path === last) return;
  last = path;
  visits += 1;
}

/** True when an earlier portal page sits behind this one in the tab's history. */
export function hasPortalHistory() {
  return visits > 1;
}
