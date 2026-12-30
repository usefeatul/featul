"use client";

import React, { useCallback, useEffect, useMemo, memo, useRef, useState, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  MouseSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type Modifier,
} from "@dnd-kit/core";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import { cn } from "@featul/ui/lib/utils";
import Docked from "@/components/global/Docked";
import RequestItem from "@/components/requests/RequestItem";
import { notion } from "@/components/requests/page/notion";
import type { RequestGroupStatus } from "@/lib/request/statuses";
import { normalizeRoadmapStatus, statusLabel, type RoadmapStatus } from "@/lib/roadmap";
import type { RequestItemData } from "@/types/request";
import { useRowMotion } from "./rowMotion";

/** How long a move can be undone. Nothing is saved, or emailed, until it has passed. */
const HOLD_MS = 6000;

/** A move on screen that the server has not been told about yet. */
type Move = {
  id: string;
  slug: string;
  from: string | null;
  fromUpdatedAt: string | null | undefined;
  to: RoadmapStatus;
  at: string;
  key: number;
};

type Lifted = { id: string; row: Node; left: number; right: number };

const rowElement = (id: string) => document.querySelector<HTMLElement>(`[data-row="${id}"]`);

/** A lifted row is as wide as the table, so it travels up and down with only a little give. */
export const mostlyVertical: Modifier = ({ transform }) => ({
  ...transform,
  x: Math.max(-8, Math.min(8, transform.x * 0.1)),
});

// Kept outside the hook: a new object each render gives every row new drag listeners.
const DRAG_START = { activationConstraint: { distance: 6 } };

/**
 * Dragging a row onto another status group moves the request there. The move
 * shows at once but is held for a few seconds, so Undo means it never happened:
 * a status change emails the request's followers, and that can't be taken back.
 * Leaving the page saves it then.
 *
 * Mouse only: on touch a long press already opens the row's menu, which holds
 * the status.
 */

export function useRowDrag({
  workspaceSlug,
  items,
  onItemsChange,
  listRef,
}: {
  workspaceSlug: string;
  items: RequestItemData[];
  onItemsChange: (update: (current: RequestItemData[]) => RequestItemData[]) => void;
  listRef: RefObject<HTMLElement | null>;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const capture = useRowMotion(listRef);
  const sensors = useSensors(useSensor(MouseSensor, DRAG_START));

  const [pending, setPending] = useState<Move | null>(null);
  // Read from listeners that outlive the render they were made in.
  const pendingRef = useRef<Move | null>(null);
  const hold = useCallback((move: Move | null) => {
    pendingRef.current = move;
    setPending(move);
  }, []);
  const moves = useRef(0);

  const [lifted, setLifted] = useState<Lifted | null>(null);
  const [over, setOver] = useState<RequestGroupStatus | null>(null);

  const shownItems = useMemo(
    () =>
      pending
        ? items.map((item) =>
            item.id === pending.id ? { ...item, roadmapStatus: pending.to, updatedAt: pending.at } : item,
          )
        : items,
    [items, pending],
  );

  const mounted = useRef(true);

  /** Saves the held move now. */
  const commit = useCallback(async () => {
    const move = pendingRef.current;
    if (!move) return;
    hold(null);
    const place = (roadmapStatus: string | null, updatedAt: string | null | undefined) =>
      onItemsChange((current) =>
        current.map((item) => (item.id === move.id ? { ...item, roadmapStatus, updatedAt } : item)),
      );
    place(move.to, move.at);
    try {
      // `keepalive` lets the save finish when the tab is closing.
      await client.board.updatePostMeta.$post(
        { postId: move.id, roadmapStatus: move.to },
        { init: { keepalive: true } },
      );
      void queryClient.invalidateQueries({ queryKey: ["status-counts", workspaceSlug] });
      void queryClient.invalidateQueries({ queryKey: ["request-peek", workspaceSlug, move.slug] });
      if (mounted.current) router.refresh();
    } catch {
      place(move.from, move.fromUpdatedAt);
      toast.error("Failed to update status");
    }
  }, [hold, onItemsChange, queryClient, router, workspaceSlug]);

  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => void commit(), HOLD_MS);
    return () => clearTimeout(timer);
  }, [pending, commit]);

  const commitRef = useRef(commit);
  commitRef.current = commit;
  useEffect(() => {
    mounted.current = true;
    const flush = () => void commitRef.current();
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      mounted.current = false;
      flush();
    };
  }, []);

  /** Forgets the held move without saving it, for when something newer has replaced it. */
  const discard = useCallback(
    (id: string) => {
      if (pendingRef.current?.id === id) hold(null);
    },
    [hold],
  );

  const undo = useCallback(() => {
    const move = pendingRef.current;
    if (!move) return;
    const list = listRef.current;
    const from = normalizeRoadmapStatus(move.from);
    // Leaves from the row, or from the group's name when the row is inside a closed group.
    const source =
      rowElement(move.id)?.querySelector("[data-row-body]") ??
      list?.querySelector(`[data-status-group="${move.to}"] h2`);
    if (source) capture(move.id, from, source);
    hold(null);
  }, [capture, hold, listRef]);

  const releaseClick = useRef<() => void>(() => undefined);

  // Letting go over the row it came from is still a click on its link, which would open it.
  const holdClick = () => {
    const stop = (event: MouseEvent) => event.preventDefault();
    window.addEventListener("click", stop, true);
    releaseClick.current = () => setTimeout(() => window.removeEventListener("click", stop, true), 0);
  };

  const onDragStart = useCallback(({ active }: DragStartEvent) => {
    holdClick();
    const id = String(active.id);
    const row = rowElement(id);
    const body = row?.querySelector("[data-row-body]");
    if (!row || !body) return;
    const outer = row.getBoundingClientRect();
    const inner = body.getBoundingClientRect();
    // Copied now, before the row left behind turns into an empty slot.
    setLifted({ id, row: body.cloneNode(true), left: inner.left - outer.left, right: outer.right - inner.right });
  }, []);

  const onDragOver = useCallback(({ over }: DragOverEvent) => {
    setOver(over ? (String(over.id) as RequestGroupStatus) : null);
  }, []);

  const onDragCancel = useCallback(() => {
    releaseClick.current();
    setLifted(null);
    setOver(null);
  }, []);

  const onDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      releaseClick.current();
      setLifted(null);
      setOver(null);
      const item = shownItems.find((candidate) => candidate.id === active.id);
      if (!item) return;
      const current = normalizeRoadmapStatus(item.roadmapStatus);
      const to = over ? normalizeRoadmapStatus(String(over.id)) : current;

      const card = document.querySelector("[data-lifted-row]");
      if (card) capture(item.id, to, card);
      if (to === current) return;

      const held = pendingRef.current;
      const again = held?.id === item.id ? held : null;
      // Only one move can be undone, so moving something else saves the last one.
      if (held && !again) void commit();
      // Dragged back where it started: the same as Undo.
      if (again && normalizeRoadmapStatus(again.from) === to) return hold(null);

      moves.current += 1;
      hold({
        id: item.id,
        slug: item.slug,
        from: again ? again.from : item.roadmapStatus,
        fromUpdatedAt: again ? again.fromUpdatedAt : item.updatedAt,
        to,
        at: new Date().toISOString(),
        key: moves.current,
      });
    },
    [capture, commit, hold, shownItems],
  );

  return {
    shownItems,
    pending,
    lifted,
    over,
    draggingItem: lifted ? shownItems.find((item) => item.id === lifted.id) : undefined,
    commit,
    discard,
    undo,
    context: { sensors, onDragStart, onDragOver, onDragEnd, onDragCancel },
  };
}

/** One status group as a drop target. A closed one has no rows to aim between, so it lights up. */
export function StatusDropGroup({
  status,
  lit,
  children,
}: {
  status: RequestGroupStatus;
  lit: boolean;
  children: React.ReactNode;
}) {
  const { setNodeRef } = useDroppable({ id: status });
  return (
    <li ref={setNodeRef} data-status-group={status} className="relative list-none">
      <ul className="m-0 list-none p-0">{children}</ul>
      {lit ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-4 left-1 z-10 rounded-[8px] bg-[#2383E2]/[0.1] ring-1 ring-[#2383E2] ring-inset sm:right-6 sm:left-9 lg:right-10"
        />
      ) : null}
    </li>
  );
}

/** Where the dragged row will sit once dropped. */
export function DropLine() {
  return (
    <li aria-hidden data-drop-line className="pointer-events-none relative z-20 h-0 list-none">
      <span className="absolute -top-px right-4 left-1 h-0.5 bg-[#2383E2] sm:right-6 sm:left-9 lg:right-10">
        <span className="absolute -top-[3px] -left-1 size-2 rounded-[50%]! border-2 border-[#2383E2] bg-background" />
      </span>
    </li>
  );
}

/** While lifted, the row's own place stays marked as an empty slot. */
export const dragSlotClass = cn(
  "[&_[data-row-body]]:rounded-[7px] [&_[data-row-body]]:border [&_[data-row-body]]:border-dashed",
  "[&_[data-row-body]]:border-[#C7C6C4] [&_[data-row-body]]:bg-[#37352F]/[0.03] [&_[data-row-body]>*]:invisible",
  "dark:[&_[data-row-body]]:border-[#4A4A4A] dark:[&_[data-row-body]]:bg-white/[0.02]",
);

/** A table row that can be picked up and carried to another status. */
export const DraggableRow = memo(function DraggableRow({
  dragDisabled,
  onContextMenu,
  ...props
}: React.ComponentProps<typeof RequestItem> & { dragDisabled: boolean; onContextMenu?: () => void }) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: props.item.id, disabled: dragDisabled });
  const onMouseDown = listeners?.onMouseDown as React.MouseEventHandler<HTMLLIElement> | undefined;
  const id = props.item.id;
  // One object for as long as nothing about the drag changes, so the row can skip re-rendering.
  const liProps = useMemo(
    () =>
      ({
        ref: setNodeRef,
        "data-row": id,
        className: cn(isDragging && dragSlotClass),
        // The browser would drag the row's link itself and take the pointer away.
        onDragStart: (event) => event.preventDefault(),
        onContextMenuCapture: onContextMenu,
        // Menus and dialogs opened from the row bubble here too; only the row itself drags.
        onMouseDown: (event) => {
          if (event.currentTarget.contains(event.target as Node)) onMouseDown?.(event);
        },
      }) as React.ComponentProps<"li">,
    [setNodeRef, id, isDragging, onContextMenu, onMouseDown],
  );
  return <RequestItem {...props} liProps={liProps} />;
});

/** What follows the pointer: the row itself, lifted off the table. */
export function LiftedRow({ lifted, className }: { lifted: Lifted; /** The row's height, if not the roadmap's. */ className?: string }) {
  const fill = useCallback(
    (element: HTMLDivElement | null) => element?.replaceChildren(lifted.row.cloneNode(true)),
    [lifted],
  );
  return (
    <div style={{ paddingLeft: lifted.left, paddingRight: lifted.right }}>
      {/* Left square, so the landing can measure from it. */}
      <div data-lifted-row className={cn("h-10", className)}>
        <div
          ref={fill}
          data-row-card
          className={cn(
            "flex h-10 cursor-grabbing overflow-hidden rounded-[9px] border border-[#E3E2E0] bg-white text-sm",
            "rotate-[-0.9deg] scale-[1.01] shadow-[0_18px_34px_rgba(15,15,15,0.22)] dark:border-[#3D3D3D] dark:bg-[#262626] dark:shadow-[0_18px_34px_rgba(0,0,0,0.6)]",
            "transition-[rotate,scale,box-shadow] duration-[120ms] ease-out starting:rotate-0 starting:scale-100 starting:shadow-none motion-reduce:transition-none",
            "[&>[data-row-body]]:border-0! [&>[data-row-body]]:bg-transparent!",
            notion.font,
            notion.text,
            className,
          )}
        />
      </div>
    </div>
  );
}

/** The bar at the bottom of the page while a move can still be taken back. */
export function UndoToast({ move, onUndo }: { move: Move; onUndo: () => void }) {
  const countDown = useCallback((element: HTMLSpanElement | null) => {
    element?.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: HOLD_MS, fill: "forwards" });
  }, []);
  return (
    <Docked>
      <div
        role="status"
        className={cn(
          "pointer-events-auto relative flex h-10 items-center gap-3 overflow-hidden rounded-[10px] bg-white pr-1.5 pl-3.5 text-[13px]",
          "shadow-[0_0_0_1px_rgba(15,15,15,0.06),0_6px_20px_rgba(15,15,15,0.12)] dark:bg-[#252525] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_6px_20px_rgba(0,0,0,0.45)]",
          "transition-[translate,opacity] duration-200 starting:translate-y-3 starting:opacity-0 motion-reduce:transition-none",
          notion.font,
          notion.text,
        )}
      >
        <span className="truncate">Moved to {statusLabel(move.to)}</span>
        <button
          type="button"
          onClick={onUndo}
          className="h-7 cursor-pointer rounded-[5px] px-2 font-semibold text-[#2383E2] hover:bg-[#2383E2]/10 dark:text-[#6FB2F5] dark:hover:bg-[#2383E2]/20"
        >
          Undo
        </button>
        {/* Restarts with each move. */}
        <span key={move.key} ref={countDown} aria-hidden className="absolute bottom-0 left-0 h-0.5 w-full origin-left bg-[#2383E2]" />
      </div>
    </Docked>
  );
}
