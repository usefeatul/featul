import { cookies } from "next/headers";
import {
  DASHBOARD_DESIGN_COOKIE,
  parseDashboardDesign,
  type DashboardDesign,
} from "./design";

export async function getDashboardDesign(): Promise<DashboardDesign> {
  const cookieStore = await cookies();
  return parseDashboardDesign(cookieStore.get(DASHBOARD_DESIGN_COOKIE)?.value);
}
