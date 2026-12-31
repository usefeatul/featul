"use client";

import React from "react";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";

const storageKey = (articleId: string) => `featul_help_vote_${articleId}`;
const viewedKey = (articleId: string) => `featul_help_viewed_${articleId}`;

/**
 * "Was this helpful?" with one remembered vote per browser; also counts one view per session.
 * `stack` puts the question above the answers, for the narrow column beside an article.
 */
export function HelpFeedback({
  slug,
  articleId,
  layout = "row",
  className,
}: {
  slug: string;
  articleId: string;
  layout?: "row" | "stack";
  className?: string;
}) {
  const [vote, setVote] = React.useState<boolean | null>(null);
  const [pending, setPending] = React.useState(false);

  React.useEffect(() => {
    const stored = window.localStorage.getItem(storageKey(articleId));
    if (stored === "yes" || stored === "no") setVote(stored === "yes");
    if (!window.sessionStorage.getItem(viewedKey(articleId))) {
      window.sessionStorage.setItem(viewedKey(articleId), "1");
      void client.help.view.$post({ slug, articleId }).catch(() => {});
    }
  }, [slug, articleId]);

  const choose = async (helpful: boolean) => {
    if (pending || vote === helpful) return;
    const previous = vote;
    setVote(helpful);
    setPending(true);
    try {
      const res = await client.help.feedback.$post({
        slug,
        articleId,
        helpful,
        previous: previous ?? undefined,
      });
      if (!res.ok) throw new Error();
      window.localStorage.setItem(storageKey(articleId), helpful ? "yes" : "no");
      toast.success(helpful ? "Thanks for letting us know." : "Thanks. We'll work on this article.");
    } catch {
      setVote(previous);
      toast.error("Couldn't save your feedback. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2", className)}>
      <p className={cn("m-0 text-xs leading-4", notion.faint, layout === "row" && "text-sm", layout === "stack" && "w-full")}>
        Was this helpful?
      </p>
      <div className="flex items-center gap-1.5">
        {([true, false] as const).map((helpful) => {
          const selected = vote === helpful;
          return (
            <button
              key={String(helpful)}
              type="button"
              aria-pressed={selected}
              disabled={pending}
              onClick={() => choose(helpful)}
              className={cn(
                "inline-flex h-7 cursor-pointer items-center rounded-[6px] px-2.5 text-sm transition-colors disabled:cursor-default",
                selected
                  ? "bg-[#2383E2]/[0.12] font-medium text-[#1F6FC0] dark:bg-[#2383E2]/20 dark:text-[#7DB8F0]"
                  : cn("bg-[#37352F]/[0.06] hover:bg-[#37352F]/[0.1] dark:bg-white/[0.06] dark:hover:bg-white/[0.1]", notion.text),
              )}
            >
              {helpful ? "Yes" : "No"}
            </button>
          );
        })}
      </div>
    </div>
  );
}
