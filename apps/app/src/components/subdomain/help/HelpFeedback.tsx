"use client";

import React from "react";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import { cn } from "@featul/ui/lib/utils";
import { CollectIcon, DislikeIcon, LikeIcon } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { HelpAskButton } from "./HelpAskButton";

const storageKey = (articleId: string) => `featul_help_vote_${articleId}`;
const viewedKey = (articleId: string) => `featul_help_viewed_${articleId}`;

/** One remembered vote per browser, saved with an undo on failure; also counts one view per session. */
function useHelpVote(slug: string, articleId: string) {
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

  return { vote, pending, choose };
}

const blue = "text-[#2B6A8E] dark:text-[#9CC9E6]";

/**
 * The end of an article (Paper "Portal · Help article page", option 1): a blue card under a
 * "Was this helpful?" folder tab, with Yes and No, then a way to ask on the board.
 */
export function HelpFeedback({ slug, articleId, className }: { slug: string; articleId: string; className?: string }) {
  const { vote, pending, choose } = useHelpVote(slug, articleId);
  const tint = "bg-[#E3F0F6] dark:bg-[#1B3340]";

  return (
    <section aria-labelledby={`helpful-${articleId}`} className={cn("flex flex-col", className)}>
      <h2
        id={`helpful-${articleId}`}
        className={cn("m-0 inline-flex items-center gap-1.5 self-start rounded-t-lg px-3.5 pb-1.5 pt-2 text-[13px] font-semibold leading-[18px]", tint, blue)}
      >
        <CollectIcon aria-hidden className="size-3.5 shrink-0" />
        Was this helpful?
      </h2>
      <div className={cn("flex flex-col gap-3 rounded-b-[10px] rounded-tr-[10px] p-3.5 sm:px-4", tint)}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
          <p className={cn("m-0 min-w-0 flex-1 basis-56 text-sm leading-5", blue)}>
            {vote === null
              ? "Let us know so we can make this article better."
              : vote
                ? "Thanks for letting us know."
                : "Thanks. We'll work on this article."}
          </p>
          <div className="flex items-center gap-1.5">
            {([true, false] as const).map((helpful) => {
              const selected = vote === helpful;
              const Icon = helpful ? LikeIcon : DislikeIcon;
              return (
                <button
                  key={String(helpful)}
                  type="button"
                  aria-pressed={selected}
                  disabled={pending}
                  onClick={() => choose(helpful)}
                  className={cn(
                    "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-sm font-medium leading-[18px] transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default [&_svg]:size-3.5",
                    selected
                      ? "bg-[#337EA9] text-white dark:bg-[#5FA4CF] dark:text-[#10222C]"
                      : cn("bg-background hover:bg-white/70 dark:hover:bg-background/70", notion.text),
                  )}
                >
                  <Icon aria-hidden className={cn(!selected && notion.icon)} />
                  {helpful ? "Yes" : "No"}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex flex-wrap items-start gap-x-2.5 gap-y-2 rounded-lg bg-background px-3 py-2.5 sm:items-center">
          <CollectIcon aria-hidden className={cn("mt-0.5 size-4 shrink-0 sm:mt-0", notion.icon)} />
          <div className="flex min-w-0 flex-1 basis-48 flex-col">
            <p className={cn("m-0 text-sm font-medium leading-5", notion.text)}>Still stuck?</p>
            <p className={cn("m-0 text-[13px] leading-[18px]", notion.label)}>Post your question on the board and the team will answer.</p>
          </div>
          <HelpAskButton variant="button" />
        </div>
      </div>
    </section>
  );
}
