import Link from "next/link";
import Image from "next/image";
import type { MarblePost } from "@/types/marble";
import { Plate } from "@/components/landing/print";
import { Sand } from "@/components/landing/sand";
import { cardClass, cardHoverClass } from "@/components/landing/shared";
import { cn } from "@featul/ui/lib/utils";

type BlogCardProps = {
  post: MarblePost;
};

export function BlogCard({ post }: BlogCardProps) {
  const date = post.publishedAt ? new Date(post.publishedAt) : null;

  return (
    <Link
      href={`/blog/${post.slug}`}
      className="group flex h-full w-full flex-col rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      prefetch={false}
    >
      <article className={cn(cardClass, cardHoverClass, "flex min-h-full flex-col p-3.5")}>
        <Plate tone="apricot" className="aspect-[16/10] shrink-0 overflow-hidden">
          {post.coverImage ? (
            <Image
              src={post.coverImage}
              alt={`${post.title} – blog post cover`}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              placeholder="blur"
              blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAGCAYAAAD68A/GAAAACXBIWXMAAAsTAAALEwEAmpwYAAAA40lEQVR4nGNgQAJmVta/bWxs/zMwMDAwMjL+Z2Rk/M/IyPifmZn5PxMT039WVtb/zOzs/zk4OP5zcnL+5+Li+s/Nzf2fh4fnPy8v739+fv7/AgIC/4WEhP4LCwv/FxER+S8qKvpfTEzsv7i4+H8JCYn/kpKS/6WkpP5LS0v/l5GR+S8rK/tfTk7uv7y8/H8FBYX/ioqK/5WUlP4rKyv/V1FR+a+qqvpfTU3tv7q6+n8NDY3/mpqa/7W0tP5ra2v/19HR+a+rq/tfT0/vv76+/n8DA4P/hoaG/42Mjf4bGxv/BwB2mFqQvpnLTAAAAABJRU5ErkJggg=="
              className="rounded-[4px] object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transform-none"
            />
          ) : (
            <Sand grain="light" dunes="card" tone="#FFA870" />
          )}
        </Plate>

        <div className="flex flex-1 flex-col gap-4 px-2.5 pb-2 pt-5">
          <h2 className="line-clamp-3 text-[19px] font-semibold leading-6 tracking-[-0.01em] text-[#0B1E40] [font-family:var(--font-sans)]! group-hover:underline group-hover:decoration-[1.5px] group-hover:underline-offset-4">
            {post.title}
          </h2>
          <div className="mt-auto flex items-center justify-between gap-3">
            <span className="truncate rounded-lg bg-[#FFC6A1]/45 px-2.5 py-1 text-xs font-semibold text-[#3A1705]">
              {post.category?.name ?? "Blog"}
            </span>
            <time
              dateTime={date?.toISOString()}
              className="shrink-0 text-[13px] text-[#5B6477]"
            >
              {date
                ? date.toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })
                : "Latest"}
            </time>
          </div>
        </div>
      </article>
    </Link>
  );
}
