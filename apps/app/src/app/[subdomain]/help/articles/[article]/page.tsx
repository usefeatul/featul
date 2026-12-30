import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HELP_ORIGINAL_LOCALE } from "@featul/api/help/locales";
import { HelpArticleView } from "@/components/subdomain/help/HelpArticleView";
import { helpArticleMetadata, redirectHelpArticle } from "./load";

export const revalidate = 30;

type Props = { params: Promise<{ subdomain: string; article: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { subdomain, article } = await params;
  return helpArticleMetadata(subdomain, article, HELP_ORIGINAL_LOCALE);
}

export default async function HelpArticlePage({ params }: Props) {
  const { subdomain, article } = await params;
  const data = await redirectHelpArticle(subdomain, article, HELP_ORIGINAL_LOCALE);
  if (!data) notFound();
  return <HelpArticleView data={data} slug={subdomain} />;
}
