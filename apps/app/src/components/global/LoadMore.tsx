"use client";

import React from "react";
import { cn } from "@featul/ui/lib/utils";
import { LoaderIcon } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";

/**
 * The end of a list that keeps going: once it scrolls near view it asks for more, shows a
 * quiet loading line while that happens, and offers a retry if it failed. Renders nothing once
 * the list is complete.
 */
export function LoadMore({
  hasMore,
  onLoad,
  loading = false,
  failed = false,
  onRetry,
  label = "Loading more",
  className,
}: {
  hasMore: boolean;
  onLoad: () => void;
  loading?: boolean;
  failed?: boolean;
  onRetry?: () => void;
  label?: string;
  className?: string;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  // A new observer after every load fires again at once if the end is still in view, so a short
  // page fills itself.
  React.useEffect(() => {
    const el = ref.current;
    if (!el || !hasMore || failed || loading) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) onLoad();
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, failed, loading, onLoad]);

  if (!hasMore) return null;
  return (
    <div ref={ref} className={cn("flex min-h-12 items-center justify-center gap-2 py-4 text-[13px] leading-4", notion.faint, className)}>
      {failed ? (
        <button type="button" onClick={onRetry ?? onLoad} className="cursor-pointer underline-offset-2 hover:underline">
          Couldn&apos;t load more. Try again
        </button>
      ) : loading ? (
        <>
          <LoaderIcon aria-hidden className="size-3.5" />
          {label}
        </>
      ) : null}
    </div>
  );
}
