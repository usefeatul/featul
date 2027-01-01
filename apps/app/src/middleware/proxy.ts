import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"
import { rewriteSubdomain, getHostInfo } from "./host"
import { enforceWorkspaceAuth } from "./auth"
import { rewriteFeedback } from "./feedback"
import { rewriteApiHost } from "./api"
import { SETTINGS_SECTION_HEADER } from "../lib/settings/keys"

/**
 * First matching rewrite/redirect wins: API host, subdomain, feedback host, then /workspaces auth.
 * Auth pages and /start validate sessions themselves; cookie presence can be stale.
 * Unmatched requests continue.
 */
export async function middleware(req: NextRequest) {
  const ctx = getHostInfo(req)
  const rApi = rewriteApiHost(req, ctx); if (rApi) return rApi
  const r0 = rewriteSubdomain(req, ctx); if (r0) return r0
  const r3 = await rewriteFeedback(req, ctx); if (r3) return r3
  const r4 = enforceWorkspaceAuth(req); if (r4) return r4
  return NextResponse.next({ request: { headers: settingsHeaders(req) } })
}

/**
 * Tells the workspace layout which settings section `?settings=` opens, so a
 * refresh with the window open loads its data with the page. Any copy of the
 * header the browser sent is dropped first.
 */
function settingsHeaders(req: NextRequest) {
  const headers = new Headers(req.headers)
  headers.delete(SETTINGS_SECTION_HEADER)
  const section = req.nextUrl.searchParams.get("settings")
  if (section && req.nextUrl.pathname.startsWith("/workspaces/")) {
    headers.set(SETTINGS_SECTION_HEADER, section.slice(0, 32))
  }
  return headers
}
