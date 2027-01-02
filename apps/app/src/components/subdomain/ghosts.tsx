"use client";

import React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { raisedSurfaceClass } from "@featul/ui/lib/overlay";
import { cn } from "@featul/ui/lib/utils";
import { ArrowBigUp, CommentsIcon } from "@/components/global/icons";
import { Ghost, GHOST_FADE, ghostBar, ghostTitle, type GhostMessage } from "@/components/global/GhostEmpty";
import CreatePostModal from "./CreatePostModal";
import { usePortalData } from "./PortalDataProvider";
import { portalStatusLabel } from "./StatusChip";
import { useChangelogSubscription } from "./changelog/ChangelogSubscribeBar";

/* The portal's empty states (Paper "Ghost empty states · every page"): each page's own
   layout, faded, under the tilted-page icon, what's missing, one line and an action. */

const PAGE = "var(--background)";
const WIDTHS = ["w-[44%]", "w-[32%]", "w-[38%]", "w-[28%]", "w-[35%]", "w-[30%]"];
const LINE_WIDTHS = ["w-[62%]", "w-[48%]", "w-[55%]", "w-[40%]", "w-[50%]", "w-[44%]"];
const dot = "rounded-full bg-[#37352F]/[0.08] dark:bg-white/[0.08]";

/** The vote chip as the real one draws it (raised surface, arrow, count), with a bar for the count. */
function GhostVote({ vertical = false, className }: { vertical?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        raisedSurfaceClass,
        "inline-flex shrink-0 items-center justify-center text-muted-foreground",
        vertical ? "flex-col gap-1 rounded-lg" : "gap-1.5 rounded-[9px]",
        className,
      )}
    >
      <ArrowBigUp aria-hidden className="size-3.5" fill="none" />
      <span className={cn(vertical ? "h-1.5 w-3" : "h-1.5 w-3.5", ghostTitle)} />
    </span>
  );
}

/** A status icon's outline, the shape every status shares. */
const statusRing = "rounded-full border-[1.5px] border-[#37352F]/[0.16] dark:border-white/[0.16]";

/**
 * Six faded idea rows as the list draws them: on desktop like IdeaRow (vote chip, title and
 * meta, comments, voters); on a phone like MobileIdeaList (title and meta, tall vote on the right).
 */
export function IdeaGhostRows() {
  return (
    <>
      <div className="flex flex-col md:hidden">
        {GHOST_FADE.map((fade, i) => (
          <div key={i} className={cn("flex items-start gap-3 py-[11px]", fade)}>
            <span className="flex min-w-0 flex-1 flex-col gap-2.5 pt-1">
              <span className={cn("block h-2.5", ghostTitle, LINE_WIDTHS[i])} />
              <span className="flex items-center gap-1.5">
                <span className="size-4 shrink-0 rounded-full bg-[#EBEBE9] dark:bg-[#2C2C2C]" />
                <span className={cn("h-1.5 w-12", ghostBar)} />
                <span className={cn("size-[13px] shrink-0", statusRing)} />
                <span className={cn("h-1.5 w-10", ghostBar)} />
              </span>
            </span>
            <GhostVote vertical className="h-[46px] w-11 rounded-[10px]" />
          </div>
        ))}
      </div>
      <IdeaGhostRowsDesktop />
    </>
  );
}

function IdeaGhostRowsDesktop() {
  return (
    <div className="flex flex-col max-md:hidden">
      {GHOST_FADE.map((fade, i) => (
        <div key={i} className={cn("flex h-[68px] items-center gap-4 py-2.5 pr-2.5 pl-2", fade)}>
          <GhostVote className="h-8 w-16" />
          <span className="flex min-w-0 flex-1 flex-col gap-2">
            <span className={cn("block h-2.5", ghostTitle, WIDTHS[i])} />
            <span className="flex items-center gap-2">
              <span className={cn("h-1.5 w-14", ghostBar)} />
              <span className={cn("size-[13px] shrink-0", statusRing)} />
              <span className={cn("h-1.5 w-12", ghostBar)} />
            </span>
          </span>
          <span className="flex w-10 shrink-0 items-center gap-[5px]">
            <CommentsIcon aria-hidden className="size-3.5 text-[#C7C6C3] dark:text-[#5A5A5A]" />
            <span className={cn("h-1.5 w-2.5", ghostBar)} />
          </span>
          <span className="hidden w-[58px] shrink-0 justify-end -space-x-2 sm:flex">
            {[0, 1, 2].map((v) => (
              <span key={v} className="size-6 rounded-full bg-[#EBEBE9] ring-2 ring-background dark:bg-[#2C2C2C]" />
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}

/** A way to share an idea from an empty state: the composer, with a title to start from. */
export function useShareIdea(boardSlug?: string) {
  const data = usePortalData();
  const [title, setTitle] = React.useState<string | null>(null);
  const modal = (
    <CreatePostModal
      open={title !== null}
      onOpenChange={(open) => {
        if (!open) setTitle(null);
      }}
      workspaceSlug={data.subdomain}
      boardSlug={boardSlug ?? data.subdomain}
      initialTitle={title || undefined}
    />
  );
  return { share: (start = "") => setTitle(start), modal };
}

/**
 * The feedback board with nothing to list: no ideas yet, a search that found none, or a
 * status filter that left none.
 */
export function BoardEmpty({
  boardSlug,
  searchQuery,
  statuses,
}: {
  boardSlug?: string;
  searchQuery: string;
  statuses: string[];
}) {
  const { share, modal } = useShareIdea(boardSlug);
  const pathname = usePathname();
  const params = useSearchParams();
  const everyStatus = React.useMemo(() => {
    const next = new URLSearchParams(params.toString());
    next.delete("status");
    next.delete("page");
    const query = next.toString();
    return query ? `${pathname}?${query}` : pathname;
  }, [params, pathname]);

  const message = searchQuery
    ? {
        kind: "search" as const,
        badge: false,
        title: `No ideas match “${searchQuery}”`,
        line: "Try other words, or share it so others can vote.",
        action: { label: `Share “${searchQuery}”`, onClick: () => share(searchQuery) },
      }
    : statuses.length > 0
      ? {
          kind: "search" as const,
          badge: false,
          title:
            statuses.length === 1
              ? `No ${portalStatusLabel(statuses[0]).toLowerCase()} ideas`
              : "No ideas with these statuses",
          line: statuses.length === 1 ? "Nothing has this status yet." : "Nothing has these statuses yet.",
          action: { label: "Show every status", href: everyStatus },
        }
      : {
          kind: "idea" as const,
          badge: true,
          title: "No ideas yet",
          line: "Ideas people share show up here, and everyone can vote on them.",
          action: { label: "Share the first idea", onClick: () => share() },
        };

  return (
    <>
      <Ghost rows={<IdeaGhostRows />} surface={PAGE} {...message} />
      {modal}
    </>
  );
}

/** The phone search sheet when nothing matches: the same ghost over its result rows. */
export function SearchSheetGhost({
  title,
  line,
  action,
}: {
  title: string;
  line: string;
  action: { label: string; onClick: () => void };
}) {
  return (
    <Ghost
      surface={PAGE}
      kind="search"
      badge={false}
      title={title}
      line={line}
      action={action}
      messageClassName="px-8"
      rows={
        <div className="flex flex-col">
          {GHOST_FADE.map((fade, i) => (
            <div key={i} className={cn("flex h-[60px] items-center gap-3 px-4", fade)}>
              <span className="flex min-w-0 flex-1 flex-col gap-2">
                <span className={cn("block h-2.5", ghostTitle, WIDTHS[i])} />
                <span className="flex items-center gap-1.5">
                  <span className={cn("size-3 shrink-0", statusRing)} />
                  <span className={cn("h-1.5 w-14", ghostBar)} />
                </span>
              </span>
              <GhostVote vertical className="h-[42px] w-10" />
            </div>
          ))}
        </div>
      }
    />
  );
}

/** The public changelog before anything is posted: a faded month of updates and a way to hear first. */
export function ChangelogEmpty({ slug }: { slug: string }) {
  const { subscribed, pending, toggle, authModal } = useChangelogSubscription(slug);
  return (
    <>
      <Ghost
        className="overflow-visible"
        surface={PAGE}
        kind="update"
        badge={false}
        title="No updates yet"
        line={
          subscribed
            ? "New features and fixes show up here. You're subscribed, so you'll get an email."
            : "New features and fixes show up here as the team ships them."
        }
        action={subscribed || pending ? null : { label: "Get updates by email", onClick: toggle }}
        rows={
          <div className="@container/feed flex flex-col">
            {/* A month heading, then updates as ChangelogFeed draws them: date, title, lines, cover beside. */}
            <span className="flex h-8 items-center border-b border-[#E9E9E7] pb-2.5 dark:border-white/[0.09]">
              <span className={cn("block h-3.5 w-36", ghostTitle)} />
            </span>
            {GHOST_FADE.map((fade, i) => (
              <div key={i} className={cn("flex gap-10 border-b border-[#E9E9E7] py-6 dark:border-white/[0.09]", fade)}>
                <div className="flex min-w-0 flex-1 flex-col gap-3">
                  <span className="flex h-[18px] items-center gap-2">
                    <span className={cn("block h-2 w-16", ghostBar)} />
                    <span className={cn("block h-4 w-12 rounded-[4px]", ghostBar)} />
                  </span>
                  <span className="flex h-[30px] items-center">
                    <span className={cn("block h-3 w-full", ghostTitle)} style={{ maxWidth: `${[44, 32, 38, 28, 35, 30][i]}%` }} />
                  </span>
                  <span className={cn("block h-2", ghostBar, "w-[86%]")} />
                  <span className={cn("block h-2", ghostBar, LINE_WIDTHS[i])} />
                  <span className="flex items-center gap-2 pt-1">
                    <span className={cn("size-5 rounded-full", ghostBar)} />
                    <span className={cn("h-1.5 w-20", ghostBar)} />
                  </span>
                </div>
                <span className="hidden aspect-[5/3] w-[280px] shrink-0 self-start rounded-md bg-[#37352F]/[0.04] @2xl/feed:block dark:bg-white/[0.04]" />
              </div>
            ))}
          </div>
        }
      />
      {authModal}
    </>
  );
}

/** The help center with nothing published: faded collection cards. */
export function HelpHomeEmpty({ feedbackHref }: { feedbackHref: string }) {
  return (
    <Ghost
      className="mt-8 max-md:mt-6"
      surface={PAGE}
      kind="article"
      badge={false}
      title="No articles yet"
      line="Answers to common questions show up here once the team publishes them."
      action={{ label: "Share feedback instead", href: feedbackHref }}
      rows={
        <div className="grid grid-cols-2 gap-x-5 gap-y-6 sm:grid-cols-3">
          {GHOST_FADE.map((fade, i) => (
            <div key={i} className={cn("flex flex-col gap-2.5", fade)}>
              <span className="flex h-24 items-center justify-center rounded-[8px] bg-[#37352F]/[0.04] dark:bg-white/[0.04]">
                <span className="size-10 rounded-[10px] bg-[#37352F]/[0.06] dark:bg-white/[0.06]" />
              </span>
              <span className={cn("block h-2.5", ghostTitle, i % 2 ? "w-[50%]" : "w-[62%]")} />
              <span className={cn("block h-2", ghostBar, "w-[84%]")} />
            </div>
          ))}
        </div>
      }
    />
  );
}

/** Help search when nothing matches: faded result rows in the list. */
export function HelpSearchGhost({ query, onAsk }: { query: string; onAsk?: () => void }) {
  return (
    <Ghost
      surface="var(--popover)"
      kind="search"
      badge={false}
      title={`No articles match “${query}”`}
      line={onAsk ? "Try other words, or let AI answer." : "Try other words."}
      action={onAsk ? { label: "Ask AI", onClick: onAsk } : null}
      messageClassName="px-8"
      rows={
        <div className="flex flex-col py-1">
          {GHOST_FADE.map((fade, i) => (
            <div key={i} className={cn("flex h-[34px] items-center gap-3 px-2.5", fade)}>
              <span className="size-4 shrink-0 rounded-[4px] bg-[#37352F]/[0.07] dark:bg-white/[0.08]" />
              <span className={cn("block h-2", ghostTitle, WIDTHS[i])} />
              <span className={cn("ml-auto h-1.5 w-14", ghostBar)} />
            </div>
          ))}
        </div>
      }
    />
  );
}

/** The help search results page when nothing matches: faded result rows, as the page lists them. */
export function HelpSearchPageEmpty({ query, className }: { query: string; className?: string }) {
  return (
    <Ghost
      className={className}
      surface={PAGE}
      kind="search"
      badge={false}
      title={query ? `No articles match “${query}”` : "Search the help center"}
      line={query ? "Try other words, or ask the team on the board." : "Type a question or a few words above."}
      action={null}
      rows={
        <div className="flex flex-col">
          {GHOST_FADE.map((fade, i) => (
            <div key={i} className={cn("flex items-start gap-2.5 py-3", fade)}>
              <span className="mt-0.5 size-4 shrink-0 rounded-[4px] bg-[#37352F]/[0.07] dark:bg-white/[0.08]" />
              <span className="flex min-w-0 flex-1 flex-col gap-2">
                <span className={cn("block h-2.5", ghostTitle, WIDTHS[i])} />
                <span className={cn("block h-2", ghostBar, LINE_WIDTHS[i])} />
              </span>
              <span className={cn("mt-1 h-1.5 w-16 max-sm:hidden", ghostBar)} />
            </div>
          ))}
        </div>
      }
    />
  );
}

/** The bell's panel with nothing in it. */
export function NotificationsGhost() {
  return (
    <Ghost
      surface="var(--card)"
      kind="bell"
      badge={false}
      title="No notifications yet"
      line="Replies and status changes on ideas you follow land here."
      messageClassName="px-8"
      rows={
        <div className="flex flex-col py-1.5">
          {GHOST_FADE.map((fade, i) => (
            <div key={i} className={cn("flex h-[42px] items-center gap-2.5 px-3.5", fade)}>
              <span className={cn("size-7 shrink-0", dot)} />
              <span className="flex min-w-0 flex-1 flex-col gap-2">
                <span className={cn("block h-2", ghostTitle, LINE_WIDTHS[i])} />
                <span className={cn("block h-1.5", ghostBar, WIDTHS[i])} />
              </span>
            </div>
          ))}
        </div>
      }
    />
  );
}

/** An idea on the portal that nobody has commented on yet. */
export function CommentsGhost({ onWrite }: { onWrite: () => void }) {
  return (
    <Ghost
      surface={PAGE}
      kind="comment"
      title="No comments yet"
      line="Add what this would help you do, or ask the team a question."
      action={{ label: "Write the first comment", onClick: onWrite }}
      rows={
        <div className="flex flex-col">
          {GHOST_FADE.map((fade, i) => (
            <div key={i} className={cn("flex h-12 gap-2.5", fade)}>
              <span className={cn("size-6 shrink-0", dot)} />
              <span className="flex min-w-0 flex-1 flex-col gap-2 pt-1">
                <span className="flex items-center gap-2">
                  <span className={cn("h-2 w-16", ghostTitle)} />
                  <span className={cn("h-1.5 w-9", ghostBar)} />
                </span>
                <span className={cn("block h-1.5", ghostBar, LINE_WIDTHS[i])} />
              </span>
            </div>
          ))}
        </div>
      }
    />
  );
}

export type GhostMessageProps = Omit<React.ComponentProps<typeof GhostMessage>, "className" | "surface">;

/** The roadmap's phone list with nothing in it: faded rows with their date lines. */
export function RoadmapMobileGhost(message: GhostMessageProps) {
  return (
    <Ghost
      surface={PAGE}
      messageClassName="px-8"
      {...message}
      rows={
        <div className="flex flex-col pt-1">
          {GHOST_FADE.map((fade, i) => (
            <div key={i} className={cn("flex flex-col gap-3 px-3 py-[13px] sm:px-4", fade)}>
              <span className="flex items-center gap-2.5">
                <span className={cn("size-3.5 shrink-0", statusRing)} />
                <span className={cn("block h-2.5", ghostTitle, WIDTHS[i])} />
                <span className="ml-auto flex items-center gap-1 text-[11px] leading-none text-[#C7C6C3] dark:text-[#5A5A5A]">
                  ▲<span className={cn("h-1.5 w-3", ghostBar)} />
                </span>
              </span>
              <span className="flex items-center gap-3 pl-6">
                <span className="relative h-1.5 flex-1 rounded-full bg-[#F1F1EF] dark:bg-white/[0.06]" />
                <span className={cn("h-1.5 w-16", ghostBar)} />
              </span>
            </div>
          ))}
        </div>
      }
    />
  );
}
