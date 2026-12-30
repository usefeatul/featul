import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { cache } from "react";
import { db } from "@featul/db";
import { findHelpArticleRedirect, getHelpArticlePageData } from "@featul/api/help/queries";
import { HELP_ORIGINAL_LOCALE } from "@featul/api/help/locales";
import { createHelpMetadata } from "@/lib/seo";
import { helpArticleHref } from "@/components/subdomain/help/content";
import { decodeSegment } from "../../segment";

/** Shared by metadata and the page so one request runs the query once. */
export const loadHelpArticle = cache((subdomain: string, segment: string, locale: string) =>
  getHelpArticlePageData(db, subdomain, decodeSegment(segment), locale),
);

/**
 * Sends an old or shared address on to where the article lives now: a translation reached
 * through the original's words when it has its own, or an address from before a change.
 */
export async function redirectHelpArticle(subdomain: string, segment: string, locale: string) {
  const slug = decodeSegment(segment);
  const data = await loadHelpArticle(subdomain, segment, locale);
  if (data) {
    const address = data.article.addresses[locale];
    if (address && address !== slug) permanentRedirect(helpArticleHref(address, locale));
    return data;
  }
  const moved = await findHelpArticleRedirect(db, subdomain, slug, locale);
  if (moved) permanentRedirect(helpArticleHref(moved, locale));
  return null;
}

export async function helpArticleMetadata(subdomain: string, segment: string, locale: string): Promise<Metadata> {
  const data = await loadHelpArticle(subdomain, segment, locale);
  const addresses = data?.article.addresses ?? {};
  const address = (code: string) => addresses[code] ?? decodeSegment(segment);
  const locales = data?.article.locales ?? [];
  return createHelpMetadata(subdomain, {
    path: helpArticleHref(address(locale), locale),
    label: data?.article.title,
    description: data?.article.summary,
    // Tells search engines these are one article in several languages.
    languages:
      locales.length > 1
        ? Object.fromEntries(
            [...locales, "x-default"].map((code) => [
              code,
              helpArticleHref(
                address(code === "x-default" ? HELP_ORIGINAL_LOCALE : code),
                code === "x-default" ? HELP_ORIGINAL_LOCALE : code,
              ),
            ]),
          )
        : undefined,
  });
}
