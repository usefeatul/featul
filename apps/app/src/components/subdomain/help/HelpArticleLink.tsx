"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { cn } from "@featul/ui/lib/utils";
import { SidePeekIcon } from "@/components/requests/page/icons";
import { PeekTip } from "@/components/requests/page/PeekTip";
import { notion, peekedRowClass, rowButtonClass } from "@/components/requests/page/notion";
import { HELP_ARTICLE_PARAM, openHelpArticleInPeek } from "./articlePeek";
import { helpArticleHref } from "./content";

type Props = Omit<React.ComponentProps<typeof Link>, "href" | "onClick"> & { slug: string };

/**
 * A link to an article that opens it in the side peek where there is room (a plain click),
 * and as its own page otherwise. The row open in the peek is outlined, as on the feedback list.
 */
export function HelpArticleLink(props: Props) {
  // Help pages are prerendered, where the address's query isn't known yet.
  return (
    <Suspense fallback={<ArticleLink {...props} peeked={false} />}>
      <PeekedArticleLink {...props} />
    </Suspense>
  );
}

function PeekedArticleLink(props: Props) {
  const peeked = useSearchParams().get(HELP_ARTICLE_PARAM) === props.slug;
  return <ArticleLink {...props} peeked={peeked} />;
}

function ArticleLink({ slug, className, children, peeked, ...props }: Props & { peeked: boolean }) {
  return (
    <Link
      {...props}
      href={helpArticleHref(slug)}
      onClick={(event) => void openHelpArticleInPeek(slug, event)}
      data-peeked={peeked || undefined}
      className={cn("group/peekrow", className, peeked && peekedRowClass)}
    >
      {children}
    </Link>
  );
}

/**
 * The OPEN chip a row shows when pointed at, as in the workspace's tables: it says a click opens
 * the article beside the list. Only where there is room for the peek; the row itself is the link.
 */
export function HelpPeekChip({ className }: { className?: string }) {
  return (
    <PeekTip>
      <span
        aria-hidden
        className={cn(
          rowButtonClass,
          "cursor-pointer self-center lg:group-hover/peekrow:flex lg:group-focus-visible/peekrow:flex",
          notion.label,
          className,
        )}
      >
        <SidePeekIcon className="size-3" />
        Open
      </span>
    </PeekTip>
  );
}
