"use client";

import React from "react";
import { cn } from "@featul/ui/lib/utils";
import { CollectIcon, SparklesIcon } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { HelpAskButton } from "./HelpAskButton";
import { HelpAskDialog } from "./HelpAskDialog";

const tint = "bg-[#E3F0F6] dark:bg-[#1B3340]";
const blue = "text-[#2B6A8E] dark:text-[#9CC9E6]";
const buttonClass = cn(
  "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-background px-3 text-[13px] font-medium leading-[18px] transition-colors hover:bg-white/70 focus-visible:outline-2 focus-visible:outline-ring dark:hover:bg-background/70 [&_svg]:size-3.5",
  notion.text,
);

/**
 * The end of a collection (Paper "Portal · Help collection page", option 1): a blue card under a
 * "Can't find what you need?" folder tab, to ask AI (when the plan has it) or ask on the board.
 */
export function HelpCantFind({
  slug,
  askAi,
  source = "these articles",
  boardOnly = false,
  className,
}: {
  slug: string;
  askAi: boolean;
  /** Where the AI answer comes from, in the card's sentence. */
  source?: string;
  /** "Still stuck?" with only the board, for pages that already show an AI answer above. */
  boardOnly?: boolean;
  className?: string;
}) {
  const [asking, setAsking] = React.useState(false);
  const withAi = askAi && !boardOnly;
  return (
    <section aria-labelledby="help-cant-find" className={cn("flex flex-col", className)}>
      <h2
        id="help-cant-find"
        className={cn("m-0 inline-flex items-center gap-1.5 self-start rounded-t-lg px-3.5 pb-1.5 pt-2 text-[13px] font-semibold leading-[18px]", tint, blue)}
      >
        <CollectIcon aria-hidden className="size-3.5 shrink-0" />
        {boardOnly ? "Still stuck?" : <>Can&apos;t find what you need?</>}
      </h2>
      <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2.5 rounded-b-[10px] rounded-tr-[10px] p-3.5 sm:pl-4", tint)}>
        <p className={cn("m-0 min-w-0 flex-1 basis-64 text-sm leading-5", blue)}>
          {withAi
            ? `Ask a question and get an answer from ${source}, or post it on the board for the team.`
            : "Post your question on the board and the team will answer."}
        </p>
        <div className="flex items-center gap-1.5">
          {withAi ? (
            <button type="button" onClick={() => setAsking(true)} className={buttonClass}>
              <SparklesIcon aria-hidden className={notion.icon} />
              Ask AI
            </button>
          ) : null}
          <HelpAskButton variant="button" className={cn(buttonClass, "border-0")} />
        </div>
      </div>
      {withAi ? <HelpAskDialog slug={slug} open={asking} onOpenChange={setAsking} initialQuestion="" /> : null}
    </section>
  );
}
