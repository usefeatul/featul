import type { Metadata } from "next";
import { cache } from "react";
import { db } from "@featul/db";
import { getHelpArticlePageData } from "@featul/api/help/queries";
import { HELP_ORIGINAL_LOCALE } from "@featul/api/help/locales";
import { createHelpMetadata } from "@/lib/seo";
import { helpArticleHref } from "@/components/subdomain/help/content";
import { decodeSegment } from "../../segment";

/** Shared by metadata and the page so one request runs the query once. */
export const loadHelpArticle = cache((subdomain: string, segment: string, locale: string) =>
  getHelpArticlePageData(db, subdomain, decodeSegment(segment), locale),
);

export async function helpArticleMetadata(subdomain: string, segment: string, locale: string): Promise<Metadata> {
  const data = await loadHelpArticle(subdomain, segment, locale);
  const slug = decodeSegment(segment);
  const locales = data?.article.locales ?? [];
  return createHelpMetadata(subdomain, {
    path: helpArticleHref(slug, locale),
    label: data?.article.title,
    description: data?.article.summary,
    // Tells search engines these are one article in several languages.
    languages:
      locales.length > 1
        ? Object.fromEntries(
            [...locales, "x-default"].map((code) => [
              code,
              helpArticleHref(slug, code === "x-default" ? HELP_ORIGINAL_LOCALE : code),
            ]),
          )
        : undefined,
  });
}
