"use client";

import { WidgetButton } from "./button";
import { ActionTooltip } from "@/components/global/ActionTooltip";

import {
  ChevronLeft,
  X,
  CollectIcon as FillFeedbackIcon,
  EditIcon as FillPenIcon,
} from "@/components/global/icons";

import { WidgetImage } from "./image";
import { WidgetHeaderSkeleton } from "./skeleton";
import type { FeedbackView, WidgetLayoutStyle } from "./types";

type Props = {
  workspaceName: string;
  workspaceLogo: string | null;
  showSubpageHeader: boolean;
  isChangelogDetail: boolean;
  isFeedback: boolean;
  feedbackView: FeedbackView;
  feedbackTitle: string;
  fullscreen?: boolean;
  loading?: boolean;
  hideCompose?: boolean;
  layoutStyle?: WidgetLayoutStyle;
  onBack: () => void;
  onCompose: () => void;
  onClose: () => void;
};

export function Header({
  workspaceName,
  workspaceLogo,
  showSubpageHeader,
  isChangelogDetail,
  isFeedback,
  feedbackView,
  feedbackTitle,
  fullscreen = false,
  loading = false,
  hideCompose = false,
  layoutStyle = "comfortable",
  onBack,
  onCompose,
  onClose,
}: Props) {
  const headerPad =
    layoutStyle === "compact"
      ? "px-3 py-2"
      : layoutStyle === "spacious"
        ? "px-5 py-4"
        : "px-4 py-3";
  return (
    <header
      className={`flex shrink-0 items-center gap-2 ${headerPad} min-[380px]:gap-2.5 ${
        fullscreen ? "min-h-12" : ""
      }`}
    >
      {loading && !showSubpageHeader ? (
        <>
          <WidgetHeaderSkeleton />
          <ActionTooltip label="Close">
            <button
              type="button"
              onClick={onClose}
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-transparent text-[rgb(var(--widget-fg)/0.45)] transition-colors hover:bg-[rgb(var(--widget-fg)/0.06)] hover:text-[rgb(var(--widget-fg))]"
              aria-label="Close widget"
            >
              <X className="size-4" />
            </button>
          </ActionTooltip>
        </>
      ) : (
        <>
          {showSubpageHeader ? (
            <ActionTooltip label="Back">
              <button
                type="button"
                onClick={onBack}
                className="flex size-8 cursor-pointer items-center justify-center rounded-lg bg-transparent text-[rgb(var(--widget-fg)/0.55)] transition-colors hover:bg-[rgb(var(--widget-fg)/0.06)] hover:text-[rgb(var(--widget-fg))]"
                aria-label="Back"
              >
                <ChevronLeft className="size-5" />
              </button>
            </ActionTooltip>
          ) : (
            <div
              className={`flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg ${
                workspaceLogo ? "" : "bg-[rgb(var(--widget-fg)/0.06)]"
              }`}
            >
              {workspaceLogo ? (
                <WidgetImage
                  url={workspaceLogo}
                  alt=""
                  className="size-full"
                  imgClassName="size-full object-contain"
                  preview={false}
                />
              ) : (
                <FillFeedbackIcon className="size-4 text-[rgb(var(--widget-fg))]" size={16} />
              )}
            </div>
          )}

          {isFeedback && feedbackView === "detail" ? (
            <div className="min-w-0 flex-1" />
          ) : isChangelogDetail ? (
            <div className="min-w-0 flex-1" />
          ) : isFeedback && feedbackView === "compose" ? (
            <p className="min-w-0 flex-1 text-[15px] font-semibold tracking-tight">{feedbackTitle}</p>
          ) : (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold tracking-tight">{workspaceName}</p>
            </div>
          )}

          {!showSubpageHeader && !hideCompose ? (
            <WidgetButton
              type="button"
              onClick={onCompose}
              aria-label="Give feedback"
              className="h-8 gap-1.5 px-2.5 text-xs font-semibold min-[380px]:px-3"
            >
              <FillPenIcon className="size-3.5" size={14} />
              <span className="hidden min-[360px]:inline">Give feedback</span>
            </WidgetButton>
          ) : null}

          <ActionTooltip label="Close">
            <button
              type="button"
              onClick={onClose}
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-transparent text-[rgb(var(--widget-fg)/0.45)] transition-colors hover:bg-[rgb(var(--widget-fg)/0.06)] hover:text-[rgb(var(--widget-fg))]"
              aria-label="Close widget"
            >
              <X className="size-4" />
            </button>
          </ActionTooltip>
        </>
      )}
    </header>
  );
}
