import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { HELP_ORIGINAL_LOCALE, isHelpTranslationLocale } from "@featul/api/help/locales";
import { HelpArticleView } from "@/components/subdomain/help/HelpArticleView";
import { helpArticleHref } from "@/components/subdomain/help/content";
import { decodeSegment } from "../../../segment";
import { helpArticleMetadata, redirectHelpArticle } from "../load";

export const revalidate = 30;

type Props = { params: Promise<{ subdomain: string; article: string; locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { subdomain, article, locale } = await params;
  return isHelpTranslationLocale(locale) ? helpArticleMetadata(subdomain, article, locale) : {};
}

export default async function TranslatedHelpArticlePage({ params }: Props) {
  const { subdomain, article, locale } = await params;
  // English already lives at the article's own address.
  if (locale === HELP_ORIGINAL_LOCALE) permanentRedirect(helpArticleHref(decodeSegment(article)));
  if (!isHelpTranslationLocale(locale)) notFound();

  const data = await redirectHelpArticle(subdomain, article, locale);
  if (!data) notFound();
  return <HelpArticleView data={data} slug={subdomain} />;
}
