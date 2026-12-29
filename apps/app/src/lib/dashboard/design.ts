/**
 * Which dashboard a person sees: the current one, or the classic layout from
 * before the December 2026 redesign (flat request list, sidebar account menu,
 * Comments and Activity tabs, Inter Tight). Kept per browser in a cookie so the
 * server renders the right shell on the first paint.
 */
export type DashboardDesign = "new" | "classic";

export const DASHBOARD_DESIGN_COOKIE = "featul_dashboard_design";

export function parseDashboardDesign(value?: string | null): DashboardDesign {
  return value === "classic" ? "classic" : "new";
}
