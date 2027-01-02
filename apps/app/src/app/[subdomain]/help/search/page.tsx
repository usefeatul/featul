import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@featul/db";
import { getHelpSearchPageData } from "@featul/api/help/rank";
import { createHelpMetadata } from "@/lib/seo";
import { HelpSearchResults } from "@/components/subdomain/help/HelpSearchResults";

type Props = {
  params: Promise<{ subdomain: string }>;
  searchParams: Promise<{ q?: string | string[] }>;
};

function readQuery(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ subdomain }, { q }] = await Promise.all([params, searchParams]);
  const query = readQuery(q);
  return createHelpMetadata(subdomain, {
    path: "/help/search",
    label: query ? `Results for “${query.slice(0, 60)}”` : "Search",
    indexable: false,
  });
}

export default async function HelpSearchPage({ params, searchParams }: Props) {
  const [{ subdomain }, { q }] = await Promise.all([params, searchParams]);
  const data = await getHelpSearchPageData(db, subdomain, readQuery(q));
  if (!data) notFound();
  return <HelpSearchResults data={data} slug={subdomain} />;
}
