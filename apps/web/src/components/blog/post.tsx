import Link from "next/link";
import { Prose } from "@/components/blog/prose";
import { generateToc } from "@/lib/toc";
import { TableOfContents } from "@/components/blog/toc";
import { PromoCard } from "@/components/blog/promo";
import { PreferredSourceCard } from "@/components/preferred-source/card";
import type { MarblePost } from "@/types/marble";
import { ReadingProgress } from "@/components/blog/progress";
import Image from "next/image";
import { cn } from "@featul/ui/lib/utils";
import { cardClass } from "@/components/landing/shared";

type SinglePostProps = {
  post: MarblePost;
  backHref?: string;
  showBack?: boolean;
  /** When false, title/meta are rendered by the page sky header instead. */
  showHeader?: boolean;
};

function estimateReadingTime(html?: string | null) {
  if (!html) return null;
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const words = text.trim().split(" ").filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function getPostReadingMinutes(html?: string | null) {
  return estimateReadingTime(html);
}

export function SinglePost({ post, showHeader = true }: SinglePostProps) {
  const date = post.publishedAt ? new Date(post.publishedAt) : null;
  const { html, items } = generateToc(post.content);
  const reading = estimateReadingTime(html);
  const author =
    post.author ??
    (post.authors && post.authors.length > 0 ? post.authors[0] : null);
  const authorName = author?.name ?? null;

  return (
    <article className={showHeader ? "py-16 md:py-24" : ""}>
      <ReadingProgress targetSelector="article" position="bottom" />
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-10">
        <div className="w-full min-w-0 text-left">
          {showHeader ? (
            <>
              <nav
                aria-label="Breadcrumb"
                className="mb-3 text-sm text-muted-foreground"
              >
                <Link
                  href="/blog"
                  className="inline-flex items-center h-8 px-2 -mx-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 hover:text-primary"
                >
                  Blog
                </Link>
                <span aria-hidden className="mx-1">
                  ›
                </span>
                <span className="text-accent wrap-break-word">{post.title}</span>
              </nav>

              {/* Title/meta constrained to left column width */}
              <header className="mb-6 text-left">
                <h1 className="text-3xl md:text-5xl font-bold leading-tight text-foreground wrap-break-words text-balance">
                  {post.title}
                </h1>
                {post.excerpt ? (
                  <p className="text-muted-foreground mt-3">{post.excerpt}</p>
                ) : null}
                {date ? (
                  <div className="mt-3 text-xs flex items-center flex-wrap gap-2 text-muted-foreground">
                    <span>Posted on</span>
                    <time
                      className="ml-1 text-primary"
                      dateTime={date.toISOString()}
                    >
                      {date.toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "2-digit",
                      })}
                    </time>
                    {authorName || reading ? (
                      <span className="mx-2 text-foreground/30">•</span>
                    ) : null}
                    {author?.image ? (
                      <Image
                        src={author?.image ?? ""}
                        alt={author?.name ?? "Author"}
                        width={20}
                        height={20}
                        className="h-5 w-5 rounded-md  object-cover translate-y-[0.5px]"
                      />
                    ) : null}
                    {authorName ? (
                      <span className="text-foreground font-medium">
                        {authorName}
                      </span>
                    ) : null}
                    {reading ? (
                      <>
                        {authorName ? (
                          <span className="mx-2 text-foreground/30">•</span>
                        ) : null}
                        <span>{reading} min read</span>
                      </>
                    ) : null}
                  </div>
                ) : null}
              </header>
            </>
          ) : null}

          <div className="max-w-[46rem]">
            {post.coverImage ? (
              <div className={cn(cardClass, "mb-10 p-2")}>
                <Image
                  src={post.coverImage}
                  alt={`${post.title} – cover image`}
                  width={1200}
                  height={675}
                  placeholder="blur"
                  blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAGCAYAAAD68A/GAAAACXBIWXMAAAsTAAALEwEAmpwYAAAA40lEQVR4nGNgQAJmVta/bWxs/zMwMDAwMjL+Z2Rk/M/IyPifmZn5PxMT039WVtb/7Ozs/zk4OP5zcnL+5+Li+s/Nzf2fh4fnPy8v739+fv7/AgIC/4WEhP4LCwv/FxER+S8qKvpfTEzsv7i4+H8JCYn/kpKS/6WkpP5LS0v/l5GR+S8rK/tfTk7uv7y8/H8FBYX/ioqK/5WUlP4rKyv/V1FR+a+qqvpfTU3tv7q6+n8NDY3/mpqa/7W0tP5ra2v/19HR+a+rq/tfT0/vv76+/n8DA4P/hoaG/42Mjf4bGxv/BwB2mFqQvpnLTAAAAABJRU5ErkJggg=="
                  className="w-full rounded-[4px] object-cover"
                />
              </div>
            ) : null}

            {items.length > 0 ? (
              <div className="mb-8 lg:hidden w-full">
                <TableOfContents items={items} />
              </div>
            ) : null}

            <Prose html={html ?? undefined} />
            <PreferredSourceCard />
          </div>

          {/* Mobile Promo card (always visible) */}
          <div className="mt-8 lg:hidden w-full">
            <PromoCard />
          </div>
        </div>

        {/* Right column (ToC + Promo) aligned to top */}
        <aside className="hidden lg:block lg:self-start sticky top-25 max-h-[calc(100dvh-7rem)] overflow-y-auto space-y-6">
          {items.length > 0 ? <TableOfContents items={items} /> : null}
          <PromoCard />
        </aside>
      </div>
    </article>
  );
}
