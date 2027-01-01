"use client";

import React from "react";
import { AnimatePresence, usePresence, useReducedMotion } from "framer-motion";
import { cn } from "@featul/ui/lib/utils";
import {
  ArchiveIcon,
  Bell,
  CheckCircle,
  CloseSideLeftIcon,
} from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { BarTip } from "@/components/requests/page/RequestBar";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import {
  sidebarActionRowClassName,
  sidebarChipActiveClassName,
  sidebarHeaderActionClassName,
  sidebarRowIconClassName,
  sidebarSectionLabelClassName,
} from "@/components/sidebar/styles";
import type { NotificationItem } from "@/components/subdomain/NotificationsPanel";
import InboxFilterMenu from "./InboxFilterMenu";
import InboxRow from "./InboxRow";
import type { InboxViewer } from "./InboxReply";
import { useInbox, useUnreadMentions } from "./useInbox";

function isToday(value: string | Date) {
  const date = new Date(value);
  const now = new Date();
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

/** Today, then everything older, like Notion's inbox. */
function groupByDay(items: NotificationItem[]) {
  const today = items.filter((item) => isToday(item.createdAt));
  const earlier = items.filter((item) => !isToday(item.createdAt));
  return [
    { label: "Today", items: today },
    { label: "Earlier", items: earlier },
  ].filter((group) => group.items.length > 0);
}

/** The panel that slides out of the sidebar: notifications, or the requests that need the team. */
export type InboxDoorKind = "notifications" | "requests";

const InboxContext = React.createContext<{
  /** Whether notifications are open. */
  open: boolean;
  /** Opens notifications, or shuts whichever panel is open. */
  setOpen: (open: boolean) => void;
  door: InboxDoorKind | null;
  setDoor: (door: InboxDoorKind | null) => void;
  /** Each workspace has its own inbox: only this one's notifications show. */
  workspaceSlug: string;
} | null>(null);

function useInboxContext() {
  const context = React.useContext(InboxContext);
  if (!context) throw new Error("Inbox parts must be inside <InboxRoot>");
  return context;
}

/** Whether the inbox is open, for controls other than its trigger (the mobile bar). */
export function useInboxDoor() {
  return useInboxContext();
}

export const PANEL_ID = "workspace-inbox";

// The side peek's motion, mirrored: opening eases in, closing is shorter (components/global/PeekDoor).
const OPEN: KeyframeAnimationOptions = {
  duration: 280,
  easing: "cubic-bezier(0.33, 1, 0.68, 1)",
};
const CLOSE: KeyframeAnimationOptions = {
  duration: 180,
  easing: "cubic-bezier(0.4, 0, 0.6, 1)",
};

/**
 * Slides the panel, and the page with its edge. Where the page makes way for the inbox
 * (globals.css), it steps over by the inbox's width in one go; left alone, everything on it would
 * jump sideways at once, a flash on opening and closing. So its contents glide that distance
 * with the panel's edge instead, by `transform` only: the table lays itself out once, not every
 * frame. Both are started together here, so they share a start time and stay level.
 */
function slide(panel: HTMLElement, direction: "in" | "out") {
  const timing = direction === "in" ? OPEN : CLOSE;
  const shown = { transform: "translateX(0%)" };
  const shut = { transform: "translateX(-100%)" };
  // Turned around halfway, it starts again from where it is rather than from the far end.
  const from = getComputedStyle(panel).transform;
  for (const running of panel.getAnimations()) running.cancel();
  if (from !== "none") (direction === "in" ? shut : shown).transform = from;
  const motion = panel.animate(
    direction === "in" ? [shut, shown] : [shown, shut],
    {
      ...timing,
      // Shut, it stays shut until it is taken away.
      fill: direction === "out" ? "forwards" : "none",
    },
  );

  // Below that width the inbox covers the page instead, and the page stays put.
  if (window.matchMedia("(min-width: 68.75rem)").matches) {
    const width = panel.getBoundingClientRect().width;
    const offset = `translateX(${direction === "in" ? -width : width}px)`;
    for (const el of document.querySelectorAll<HTMLElement>(
      "[data-peek-frame] > *",
    )) {
      el.animate(
        [{ transform: offset }, { transform: "translateX(0px)" }],
        timing,
      );
    }
  }
  return motion;
}

function isTyping() {
  const el = document.activeElement as HTMLElement | null;
  return Boolean(
    el &&
    (el instanceof HTMLInputElement ||
      el instanceof HTMLTextAreaElement ||
      el.isContentEditable),
  );
}

/** Something layered over the page, such as a menu or dialog, owns Escape. */
function hasOpenLayer() {
  return Boolean(
    document.querySelector(
      '[data-radix-popper-content-wrapper], [role="dialog"][data-state="open"], [role="alertdialog"]',
    ),
  );
}

/**
 * The sidebar's Notifications row opens this inbox. Like the side peek, it slides out of the
 * sidebar's edge and the page makes room for it (globals.css reads `data-inbox-door`).
 * Wrap the sidebar in <InboxRoot>, put <InboxTrigger> on the row and <InboxPanel> after it.
 */
export function InboxRoot({
  workspaceSlug,
  children,
}: {
  workspaceSlug: string;
  children: React.ReactNode;
}) {
  const [door, setDoor] = React.useState<InboxDoorKind | null>(null);
  const value = React.useMemo(
    () => ({
      open: door === "notifications",
      setOpen: (next: boolean) => setDoor(next ? "notifications" : null),
      door,
      setDoor,
      workspaceSlug,
    }),
    [door, workspaceSlug],
  );
  return (
    <InboxContext.Provider value={value}>{children}</InboxContext.Provider>
  );
}

/** Passes on what it is handed (a tooltip's trigger props, say) to the button it draws. */
export function InboxTrigger({
  children,
  ref,
  onClick,
  ...rest
}: {
  children: (
    unread: number,
    open: boolean,
  ) => React.ReactElement<React.ButtonHTMLAttributes<HTMLButtonElement>>;
  ref?: React.Ref<HTMLButtonElement>;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children">) {
  const { open, setOpen, workspaceSlug } = useInboxContext();
  const unread = useUnreadMentions(workspaceSlug);
  const child = children(unread, open);
  return React.cloneElement(
    child as React.ReactElement<Record<string, unknown>>,
    {
      ...rest,
      ref,
      "aria-expanded": open,
      "aria-controls": open ? PANEL_ID : undefined,
      onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        child.props.onClick?.(event);
        if (!event.defaultPrevented) setOpen(!open);
      },
    },
  );
}

/**
 * One door for both panels: switching from notifications to requests swaps what is inside at
 * once, and only opening and shutting slide.
 */
export function InboxPanel({
  viewer,
  requests,
}: {
  viewer?: InboxViewer;
  /** What the Inbox row opens: the requests that need the team. */
  requests?: React.ReactNode;
}) {
  const { door } = useInboxContext();
  const kind = door === "requests" && !requests ? null : door;
  return (
    // Already open when the page arrives, it stands still.
    <AnimatePresence initial={false}>
      {kind ? (
        <InboxDoor
          key="inbox"
          label={kind === "requests" ? "Requests inbox" : "Inbox"}
        >
          {kind === "requests" ? (
            requests
          ) : (
            <NotificationsBody viewer={viewer} />
          )}
        </InboxDoor>
      ) : null}
    </AnimatePresence>
  );
}

function InboxDoor({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  const { setDoor } = useInboxContext();
  const [present, safeToRemove] = usePresence();
  const reduced = useReducedMotion();
  const panelRef = React.useRef<HTMLDivElement>(null);
  const close = React.useCallback(() => setDoor(null), [setDoor]);

  // In as the door opens, out once it starts to shut. A layout effect, so the slide starts in the
  // same frame as the page's step and the step never shows on its own.
  React.useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel || reduced) {
      if (!present) safeToRemove?.();
      return;
    }
    const motion = slide(panel, present ? "in" : "out");
    if (present) return;
    let done = false;
    const remove = () => {
      if (done) return;
      done = true;
      safeToRemove?.();
    };
    motion.finished.then(remove, remove);
    // Opened again before it has shut: it stays.
    return () => {
      done = true;
    };
  }, [present, reduced, safeToRemove]);

  // Escape shuts the inbox, unless a request peek is open too: that one goes first.
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (isTyping() || hasOpenLayer()) return;
      if (document.querySelector('[data-peek-door="open"]')) return;
      close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [close]);

  return (
    // The door frame stands still and clips its left edge, so the panel comes out from under the
    // sidebar instead of passing over it. Only the panel inside moves.
    <section
      id={PANEL_ID}
      aria-label={label}
      data-inbox-door={present ? "open" : "closing"}
      inert={!present}
      className={inboxDoorClass}
      onKeyDown={(event) => {
        // Escape inside the inbox is the inbox's, even with a request peek open.
        if (event.key !== "Escape" || event.defaultPrevented) return;
        if (isTyping() || hasOpenLayer()) return;
        event.preventDefault();
        event.stopPropagation();
        close();
      }}
    >
      {/* No transform left on it at rest, so it isn't the containing block for anything fixed inside. */}
      <div ref={panelRef} className={inboxPanelClass}>
        {children}
      </div>
    </section>
  );
}

function NotificationsBody({ viewer }: { viewer?: InboxViewer }) {
  const { setOpen, workspaceSlug } = useInboxContext();
  const [replyingTo, setReplyingTo] = React.useState<string | null>(null);
  const unread = useUnreadMentions(workspaceSlug);
  const inbox = useInbox(workspaceSlug, true);
  const archived = inbox.filter.show === "archived";
  const groups = React.useMemo(
    () =>
      archived
        ? [{ label: "Archived", items: inbox.items }]
        : groupByDay(inbox.items),
    [archived, inbox.items],
  );
  const close = React.useCallback(() => setOpen(false), [setOpen]);

  return (
    <>
      <div className="flex h-12 shrink-0 items-center gap-0.5 px-3">
        <h2 className="m-0 min-w-0 flex-1 truncate pl-2.5 text-sm font-semibold text-foreground">
          {archived ? "Archived" : "Inbox"}
        </h2>
        <InboxFilterMenu filter={inbox.filter} onChange={inbox.setFilter} />
        {!archived ? (
          <BarTip label={unread === 0 ? "All caught up" : "Mark all as read"}>
            {/* aria-disabled, not disabled, so the tooltip still shows when there's nothing to mark. */}
            <button
              type="button"
              aria-label="Mark all as read"
              aria-disabled={unread === 0}
              onClick={() => {
                if (unread > 0) inbox.markAllRead();
              }}
              className={cn(
                sidebarHeaderActionClassName,
                "cursor-pointer aria-disabled:cursor-default aria-disabled:opacity-40",
              )}
            >
              <CheckCircle className="size-[18px]" />
            </button>
          </BarTip>
        ) : null}
        <BarTip label="Close" shortcut="Esc">
          <button
            type="button"
            aria-label="Close"
            onClick={close}
            className={cn(sidebarHeaderActionClassName, "cursor-pointer")}
          >
            <CloseSideLeftIcon className="size-[18px]" />
          </button>
        </BarTip>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3 scrollbar-hide">
        {inbox.isLoading ? (
          <p className={cn("m-0 px-2.5 py-2 text-sm", notion.faint)}>
            Loading…
          </p>
        ) : inbox.items.length === 0 ? (
          <Empty archived={archived} narrowed={inbox.total > 0} />
        ) : (
          groups.map((group, index) => (
            <section
              key={group.label}
              aria-label={group.label}
              className={cn(index > 0 && "pt-2")}
            >
              {groups.length > 1 ? (
                <h3
                  className={cn(
                    sidebarSectionLabelClassName,
                    "m-0 min-h-[30px]",
                  )}
                >
                  {group.label}
                </h3>
              ) : null}
              <ul className="m-0 flex list-none flex-col gap-px p-0">
                {group.items.map((item) => (
                  <InboxRow
                    key={item.id}
                    item={item}
                    viewer={viewer}
                    open={replyingTo === item.id}
                    onOpenChange={(next) =>
                      setReplyingTo(next ? item.id : null)
                    }
                    onNavigate={close}
                    onMarkRead={() => inbox.markRead(item)}
                    onArchive={(next) => inbox.setArchived(item, next)}
                    onLike={() => inbox.toggleLike(item)}
                  />
                ))}
              </ul>
            </section>
          ))
        )}
      </div>

      {/* Same padding and row as the sidebar's bottom block, so the last rows line up. */}
      <div className="shrink-0 px-3 pb-2.5 pt-1">
        <ActionTooltip
          label={
            archived
              ? "Back to all notifications"
              : "Show archived notifications"
          }
          side="top"
        >
          <button
            type="button"
            aria-pressed={archived}
            onClick={() =>
              inbox.setFilter({
                ...inbox.filter,
                show: archived ? "all" : "archived",
              })
            }
            className={cn(
              sidebarActionRowClassName,
              archived && sidebarChipActiveClassName,
            )}
          >
            {archived ? (
              <Bell aria-hidden className={sidebarRowIconClassName} />
            ) : (
              <ArchiveIcon aria-hidden className={sidebarRowIconClassName} />
            )}
            <span className="min-w-0 flex-1 truncate">
              {archived ? "Back to inbox" : "Archived"}
            </span>
          </button>
        </ActionTooltip>
      </div>
    </>
  );
}

/**
 * The side peek's twin on the left: a step lighter than the sidebar, with the peek's faded line
 * on both sides, brighter against the sidebar. Over the page on narrow screens, beside it on wide ones.
 */
// On phones it covers the page above the bottom bar, which stays in reach to close it.
const inboxDoorClass =
  "fixed bottom-(--workspace-mobile-nav-height) left-0 z-40 m-0 h-[calc(100dvh-var(--workspace-mobile-nav-height))] w-screen [clip-path:inset(0_-64px_0_0)] lg:bottom-0 lg:left-(--inbox-left) lg:h-(--workspace-frame-height) lg:w-(--inbox-width) lg:max-w-[calc(100vw-var(--inbox-left))]";

const inboxPanelClass = cn(
  "relative flex h-full w-full flex-col",
  "bg-white text-sidebar-foreground dark:bg-[#242424]",
  "shadow-[12px_0_32px_rgba(15,15,15,0.06)] dark:shadow-[12px_0_32px_rgba(0,0,0,0.35)]",
  "before:pointer-events-none before:absolute before:inset-y-0 before:left-0 before:z-10 before:w-px",
  "[--inbox-line:#D3D2CE] dark:[--inbox-line:rgba(255,255,255,0.2)] before:bg-[linear-gradient(to_bottom,transparent,var(--inbox-line)_48px,var(--inbox-line)_calc(100%-48px),transparent)]",
  "after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:z-10 after:w-px",
  "[--inbox-edge:#E0E0DD] dark:[--inbox-edge:rgba(255,255,255,0.12)] after:bg-[linear-gradient(to_bottom,transparent,var(--inbox-edge)_48px,var(--inbox-edge)_calc(100%-48px),transparent)]",
);

function Empty({
  archived,
  narrowed,
}: {
  archived: boolean;
  narrowed: boolean;
}) {
  const [title, body] = archived
    ? ["Nothing archived", "Notifications you archive are kept here."]
    : narrowed
      ? [
          "Nothing matches",
          "Change the filter to see the rest of your notifications.",
        ]
      : [
          "You're all caught up",
          "When someone mentions you in a request or a changelog, it shows up here.",
        ];
  return (
    <div className="flex h-full min-h-[60vh] flex-col items-center justify-center gap-1.5 px-8 text-center">
      <span className="mb-2 flex size-12 items-center justify-center rounded-xl bg-black/[0.04] dark:bg-white/[0.06]">
        {archived ? (
          <ArchiveIcon aria-hidden className={cn("size-6", notion.icon)} />
        ) : (
          <Bell aria-hidden className={cn("size-6", notion.icon)} />
        )}
      </span>
      <p className={cn("m-0 text-[15px] font-semibold", notion.text)}>
        {title}
      </p>
      <p className={cn("m-0 max-w-[280px] text-sm leading-5", notion.label)}>
        {body}
      </p>
    </div>
  );
}
