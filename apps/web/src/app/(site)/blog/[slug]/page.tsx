import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { notFound } from "next/navigation"
import { FolderSection } from "@/components/landing/folder-section"
import { PageHero } from "@/components/landing/page-hero"
import { columnClass } from "@/components/landing/shared"
import { Promotion } from "@/components/shared/promotion"
import { homeCta } from "@/data/home"
import { getSinglePost } from "@/lib/query"
import type { MarblePostResponse } from "@/types/marble"
import { getPostReadingMinutes, SinglePost } from "@/components/blog/post"
import { createArticleMetadata } from "@/lib/seo"
import { SITE_URL } from "@/config/seo"
import { buildBlogPostingSchema, buildBlogBreadcrumbSchema } from "@/lib/schema"
import { serializeJsonLd } from "@/lib/security"
import { generateToc } from "@/lib/toc"

export const revalidate = 30

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const res = (await getSinglePost(slug)) as MarblePostResponse | undefined
  const post = res?.post
  if (!post) return { title: "Post not found" }
  return createArticleMetadata({
    title: post.title,
    description: post.excerpt || post.title,
    path: `/blog/${slug}`,
    image: post.coverImage ?? undefined,
  })
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const res = (await getSinglePost(slug)) as MarblePostResponse | undefined
  const post = res?.post
  if (!post) return notFound()

  const date = post.publishedAt ? new Date(post.publishedAt) : null
  const { html } = generateToc(post.content)
  const reading = getPostReadingMinutes(html)
  const author =
    post.author ??
    (post.authors && post.authors.length > 0 ? post.authors[0] : null)
  const authorName = author?.name ?? null

  return (
    <>
      <script
        id="blog-posting-jsonld"
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(buildBlogPostingSchema({ siteUrl: SITE_URL, slug, post })),
        }}
      />
      <script
        id="blog-breadcrumb-jsonld"
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(buildBlogBreadcrumbSchema({ siteUrl: SITE_URL, slug, title: post.title })),
        }}
      />

      <main className="flex min-h-full flex-1 flex-col overflow-x-clip" data-component="BlogPost">
        <PageHero
          title={post.title}
          description={
            <>
              {post.excerpt ? <p>{post.excerpt}</p> : null}
              {date ? (
                <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
                  <span>Posted on</span>
                  <time className="font-semibold" dateTime={date.toISOString()}>
                    {date.toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "2-digit",
                    })}
                  </time>
                  {authorName || reading ? (
                    <span className="mx-1 opacity-50">•</span>
                  ) : null}
                  {author?.image ? (
                    <Image
                      src={author.image}
                      alt={author?.name ?? "Author"}
                      width={20}
                      height={20}
                      className="h-5 w-5 translate-y-[0.5px] rounded-md object-cover"
                    />
                  ) : null}
                  {authorName ? (
                    <span className="font-semibold">{authorName}</span>
                  ) : null}
                  {reading ? (
                    <>
                      {authorName ? (
                        <span className="mx-1 opacity-50">•</span>
                      ) : null}
                      <span>{reading} min read</span>
                    </>
                  ) : null}
                </div>
              ) : null}
            </>
          }
          meta={
            <nav aria-label="Breadcrumb" className="text-sm">
              <Link
                href="/blog"
                className="-mx-2 inline-flex h-8 items-center rounded px-2 font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
              >
                Blog
              </Link>
              <span aria-hidden className="mx-1">
                ›
              </span>
              <span className="wrap-break-word">{post.title}</span>
            </nav>
          }
          className="pb-24 sm:pb-28"
        />
        <FolderSection label="Article" className="mt-0">
          <SinglePost post={post} showHeader={false} />
        </FolderSection>
      </main>
      <section className="py-16 sm:py-20" data-component="CTA">
        <div className={columnClass}>
          <Promotion title={homeCta.title} description={homeCta.description} />
        </div>
      </section>
    </>
  )
}
