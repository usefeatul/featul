"use client";

import React from "react";
import { cn } from "@featul/ui/lib/utils";
import {
  modalCardInnerClass,
  modalCardShellClass,
} from "@featul/ui/lib/overlay";
import {
  AlertCircle,
  CheckCircle,
  InfoIcon,
  LockIcon,
} from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { useSettingsPlain } from "./plain";

export type SectionCardStatus = {
  tone: "warning" | "info" | "success" | "neutral";
  label: string;
  message?: React.ReactNode;
};

const statusStyles = {
  neutral: {
    footer: "bg-linear-to-r from-muted/50 to-muted/20",
    text: "text-muted-foreground",
    badge: "bg-muted text-muted-foreground",
    icon: LockIcon,
  },
  warning: {
    footer:
      "bg-linear-to-r from-orange-500/[0.12] to-orange-500/[0.05] dark:from-orange-400/[0.16] dark:to-orange-400/[0.06]",
    text: "text-orange-700 dark:text-orange-300",
    badge: "bg-orange-500/10 text-orange-700 dark:text-orange-300",
    icon: AlertCircle,
  },
  info: {
    footer:
      "bg-linear-to-r from-blue-500/[0.12] to-blue-500/[0.05] dark:from-blue-400/[0.16] dark:to-blue-400/[0.06]",
    text: "text-blue-700 dark:text-blue-300",
    badge: "bg-blue-500/10 text-blue-700 dark:text-blue-300",
    icon: InfoIcon,
  },
  success: {
    footer:
      "bg-linear-to-r from-emerald-500/[0.12] to-emerald-500/[0.05] dark:from-emerald-400/[0.16] dark:to-emerald-400/[0.06]",
    text: "text-emerald-700 dark:text-emerald-300",
    badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    icon: CheckCircle,
  },
};

export const settingsPlanCardCurrentClass =
  "border-primary dark:border-primary/80";

export const settingsTableShellClass =
  "overflow-hidden rounded-lg border border-border/50 bg-background/50";

/** Section frame: the create-post dialog's `p-1` shell with the header inside it. */
export const settingsSectionClass = `${modalCardShellClass} flex min-w-0 flex-col`;

/** Section header row inside `settingsSurfaceShellClass`, aligned like the dialog title. */
export const settingsSurfaceHeaderClass =
  "flex flex-wrap items-center justify-between gap-3 px-2.5 py-1.5";

export const settingsSurfaceClass = `${modalCardInnerClass} min-w-0 px-5 py-4`;

export const settingsCardShellClass = `${modalCardShellClass} flex flex-col`;

export const settingsCardInnerClass = `${modalCardInnerClass} flex flex-1 flex-col px-4 py-3`;

const plainStatusText = {
  neutral: notion.faint,
  warning: "text-[#D9730D] dark:text-[#E59A5B]",
  info: "text-[#2383E2] dark:text-[#5B9FE8]",
  success: "text-[#448361] dark:text-[#6FB38A]",
};

/**
 * One settings section: a card on the settings page. Inside the settings window
 * it is a plain group instead: a small heading (with `meta` beside it and the
 * action on the right), help text, then its rows, with no card or lines.
 */
export default function SectionCard({
  title,
  description,
  children,
  action,
  icon,
  className,
  contentClassName,
  status,
  meta,
}: {
  title: string;
  description?: React.ReactNode;
  children?: React.ReactNode;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
  contentClassName?: string;
  status?: SectionCardStatus;
  /** Quiet text beside the heading in the window, such as a plan's limit. */
  meta?: React.ReactNode;
}) {
  const plain = useSettingsPlain();
  if (plain) {
    return (
      <section data-settings-group className={cn("flex min-w-0 flex-col", className)}>
        <header className="flex min-h-7 flex-wrap items-center justify-between gap-x-3 gap-y-1 pb-1">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
            <h2 className={cn("text-sm font-semibold", notion.text)}>{title}</h2>
            {status ? <span className={cn("text-[13px]", plainStatusText[status.tone])}>{status.label}</span> : null}
            {meta ? <span className={cn("text-[13px]", notion.faint)}>{meta}</span> : null}
          </div>
          {action ? <div className="flex shrink-0 items-center gap-1.5">{action}</div> : null}
        </header>
        {description ? (
          <div className={cn("pb-1.5 text-[13px] leading-5 wrap-break-word", notion.label)}>{description}</div>
        ) : null}
        {children ? <div className="min-w-0 pt-0.5">{children}</div> : null}
        {status?.message ? (
          <div role="status" className={cn("pt-2 text-[13px] leading-5 wrap-break-word", notion.label)}>
            {status.message}
          </div>
        ) : null}
      </section>
    );
  }
  const statusStyle = status ? statusStyles[status.tone] : undefined;
  const StatusIcon = statusStyle?.icon;

  return (
    <section data-settings-section className={cn(settingsSectionClass, className)}>
      <header data-settings-header className={settingsSurfaceHeaderClass}>
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          {icon ? (
            <div className="flex size-5 shrink-0 items-center justify-center">
              {icon}
            </div>
          ) : null}
          <h2 className="text-sm font-medium leading-6 text-foreground">
            {title}
          </h2>
          {status ? (
            <span
              className={cn(
                "rounded px-1.5 py-0.5 text-xs font-medium",
                statusStyle?.badge,
              )}
            >
              {status.label}
            </span>
          ) : null}
        </div>
        {action ? (
          <div className="flex shrink-0 items-center justify-end">{action}</div>
        ) : null}
      </header>
      {description || children || status?.message ? (
        <div data-settings-body className={cn(modalCardInnerClass, "min-w-0")}>
          <div className={cn("min-w-0 px-5 py-4", contentClassName)}>
            {description ? (
              <div
                className={cn(
                  "text-sm leading-relaxed text-accent wrap-break-word",
                  children ? "mb-3" : "",
                )}
              >
                {description}
              </div>
            ) : null}
            {children}
          </div>
          {status?.message && StatusIcon ? (
            <div
              role="status"
              data-settings-status
              className={cn(
                "flex items-start gap-2 border-t border-border/30 px-5 py-3 text-xs leading-5 text-muted-foreground",
                statusStyle?.footer,
              )}
            >
              <StatusIcon
                className={cn("mt-0.5 size-4 shrink-0", statusStyle?.text)}
                aria-hidden
              />
              <div className="min-w-0 wrap-break-word">{status.message}</div>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
