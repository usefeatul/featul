"use server";

import {
  loadPublicBoardRequestDetailPageData,
  loadPublicMergedPostRedirectSlug,
  type PublicBoardRequestDetailPageData,
} from "./data";

/** A public request for the portal's side peek: the same data as its own page. */
export async function loadPortalRequest(
  subdomain: string,
  slug: string,
): Promise<PublicBoardRequestDetailPageData | null> {
  if (typeof subdomain !== "string" || typeof slug !== "string") return null;
  if (!subdomain || !slug || slug.length > 300) return null;
  return loadPublicBoardRequestDetailPageData({ subdomain, postSlug: slug });
}

/** Where a public request went when it was merged away, so the peek can follow it. */
export async function loadPortalMergedSlug(subdomain: string, slug: string): Promise<string | null> {
  if (typeof subdomain !== "string" || typeof slug !== "string") return null;
  if (!subdomain || !slug || slug.length > 300) return null;
  return loadPublicMergedPostRedirectSlug({ subdomain, postSlug: slug });
}
