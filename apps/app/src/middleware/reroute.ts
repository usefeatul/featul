import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

/** Internally rewrite the current request to `pathname`, keeping query/hash. */
function rewriteTo(req: NextRequest, pathname: string, search?: Record<string, string>) {
  const url = req.nextUrl.clone();
  url.pathname = pathname;
  for (const [key, value] of Object.entries(search ?? {})) url.searchParams.set(key, value);
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-featul-public-workspace", "1");

  return NextResponse.rewrite(url, {
    request: { headers: requestHeaders },
  });
}

/**
 * Map public tenant URLs onto workspace App Router paths.
 * `/`, `/roadmap`, `/changelog`, `/help`, `/board/*` rewrite; anything else continues.
 */
export function reroute(
  req: NextRequest,
  slug: string,
  pathname: string
) {
  if (pathname === "/") {
    return rewriteTo(req, `/${slug}/${slug}`);
  }
  if (pathname === "/roadmap") {
    return rewriteTo(req, `/${slug}/roadmap`);
  }
  if (pathname === "/changelog") {
    return rewriteTo(req, `/${slug}/changelog`);
  }
  if (pathname.startsWith("/changelog/")) {
    return rewriteTo(req, `/${slug}${pathname}`);
  }
  // An article as Markdown: /help/articles/{slug}.md, or /help/articles/{slug}/{locale}.md.
  const markdown = pathname.match(/^\/help\/articles\/([^/]+?)(?:\/([^/]+))?\.md$/);
  if (markdown) {
    return rewriteTo(req, `/${slug}/help/articles/${markdown[1]}/md`, markdown[2] ? { locale: markdown[2] } : undefined);
  }
  if (pathname === "/help" || pathname.startsWith("/help/")) {
    return rewriteTo(req, `/${slug}${pathname}`);
  }
  if (pathname.startsWith("/board/")) {
    return rewriteTo(req, `/${slug}${pathname}`);
  }
  return NextResponse.next();
}
