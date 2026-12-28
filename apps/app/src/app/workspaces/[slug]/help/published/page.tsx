import { createPageMetadata } from "@/lib/seo";
import { HelpListPage } from "../list";

export const revalidate = 0;

export const metadata = createPageMetadata({
  title: "Published Articles",
  description: "Help center articles your visitors can read",
});

type Props = { params: Promise<{ slug: string }> };

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <HelpListPage slug={slug} view="published" />;
}
