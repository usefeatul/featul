import type { Metadata } from "next";
import { FolderSection } from "@/components/landing/folder-section";
import { PageHero } from "@/components/landing/page-hero";
import { getPosts } from "@/lib/query";
import { BlogCard } from "@/components/blog/card";
import { cardClass } from "@/components/landing/shared";
import { cn } from "@featul/ui/lib/utils";
import type { MarblePostListResponse } from "@/types/marble";
import { createPageMetadata } from "@/lib/seo";
import { absoluteUrl } from "@/config/seo";

export const revalidate = 30;

const blogPageMetadata = createPageMetadata({
  title: "Product Feedback & Roadmap Blog",
  description:
    "Essays on customer‑driven development, alignment, and shipping with clarity.",
  path: "/blog",
});

export const metadata: Metadata = {
  ...blogPageMetadata,
  alternates: {
    ...blogPageMetadata.alternates,
    types: {
      ...blogPageMetadata.alternates?.types,
      "application/rss+xml": absoluteUrl("/blog/feed.xml"),
    },
  },
};

export default async function BlogPage() {
  const res = (await getPosts()) as MarblePostListResponse | undefined;
  const posts = res?.posts ?? [];
  return (
    <main className="flex min-h-full flex-1 flex-col overflow-x-clip" data-component="BlogIndex">
      <PageHero
        title="Blog"
        description={<p>Thoughts, product notes, and quiet updates on building clearer customer feedback software.</p>}
        className="pb-24 sm:pb-28"
      />
      <FolderSection label="Latest posts" className="mt-0 flex-1">
      {posts.length === 0 ? (
        <div className={cn(cardClass, "px-6 py-12 text-center text-sm leading-6 text-muted-foreground")}>
          No posts yet. Connect Marble or add content to your workspace.
        </div>
      ) : (
        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <BlogCard key={post.id} post={post} />
          ))}
        </div>
      )}
      </FolderSection>
    </main>
  );
}
