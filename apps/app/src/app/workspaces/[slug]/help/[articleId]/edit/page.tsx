import { notFound } from "next/navigation";
import { createPageMetadata } from "@/lib/seo";
import ArticlePage from "@/components/help/notion/ArticlePage";
import { getHelpArticleRecord, getHelpTreeData } from "../../data";

export const revalidate = 0;

export const metadata = createPageMetadata({
  title: "Edit Article",
  description: "Edit a help center article",
});

type Props = { params: Promise<{ slug: string; articleId: string }> };

export default async function EditHelpArticlePage({ params }: Props) {
  const { slug, articleId } = await params;

  const [record, tree] = await Promise.all([getHelpArticleRecord(slug, articleId), getHelpTreeData(slug)]);
  if (!record || !tree) return notFound();
  return <ArticlePage key={articleId} workspaceSlug={slug} record={record} initialTree={tree} />;
}
