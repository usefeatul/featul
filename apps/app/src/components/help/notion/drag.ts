"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import {
  MouseSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
} from "@dnd-kit/core";

/** Where the dragged article would land: a collection, before one of its rows or at its end. */
export type DropTarget = { group: string; before: string | null };

export type LiftedArticle = { id: string; row: Node; left: number; right: number };

/**
 * The collection's ids with `id` put before `before`. `before` may be `id` itself,
 * which means it stays where it is.
 */
export function placed(ids: string[], id: string, before: string | null) {
  const next = before === id ? (ids[ids.indexOf(id) + 1] ?? null) : before;
  const rest = ids.filter((other) => other !== id);
  const at = next ? rest.indexOf(next) : -1;
  return at < 0 ? [...rest, id] : [...rest.slice(0, at), id, ...rest.slice(at)];
}

/** What is under the pointer: the collection by height, then the row by its middle. */
function targetAt(list: HTMLElement, x: number, y: number): DropTarget | null {
  const bounds = list.getBoundingClientRect();
  if (x < bounds.left || x > bounds.right) return null;
  const sections = [...list.querySelectorAll<HTMLElement>("[data-status-group]")];
  const section = sections.find((element) => y < element.getBoundingClientRect().bottom) ?? sections.at(-1);
  if (!section) return null;
  const before = [...section.querySelectorAll<HTMLElement>("[data-row]")].find((row) => {
    const rect = row.getBoundingClientRect();
    return y < rect.top + rect.height / 2;
  });
  return { group: section.dataset.statusGroup!, before: before?.dataset.row ?? null };
}

/**
 * Picking a row up and carrying it to another place, in its collection or another.
 * Mouse only: on touch a long press already opens the row's menu, which holds the moves.
 */
export function useArticleDrag({
  listRef,
  onDrop,
}: {
  listRef: RefObject<HTMLElement | null>;
  /** `card` is the lifted row, for the landing to start from. */
  onDrop: (articleId: string, target: DropTarget, card: Element | null) => void;
}) {
  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 6 } }));
  const [lifted, setLifted] = useState<LiftedArticle | null>(null);
  const [target, setTarget] = useState<DropTarget | null>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const releaseClick = useRef<() => void>(() => undefined);

  useEffect(() => {
    if (!lifted) return;
    const move = (event: MouseEvent) => {
      pointer.current = { x: event.clientX, y: event.clientY };
    };
    window.addEventListener("mousemove", move, true);
    // Keep the grabbing cursor while the pointer crosses other rows' links.
    const cursor = document.body.style.cursor;
    document.body.style.cursor = "grabbing";
    return () => {
      window.removeEventListener("mousemove", move, true);
      document.body.style.cursor = cursor;
    };
  }, [lifted]);

  const update = useCallback(() => {
    const list = listRef.current;
    const next = list ? targetAt(list, pointer.current.x, pointer.current.y) : null;
    setTarget((current) =>
      current?.group === next?.group && current?.before === next?.before ? current : next,
    );
    return next;
  }, [listRef]);

  const onDragStart = useCallback(({ active, activatorEvent }: DragStartEvent) => {
    // Letting go over the row it came from is still a click on its link, which would open it.
    const stop = (event: MouseEvent) => event.preventDefault();
    window.addEventListener("click", stop, true);
    releaseClick.current = () => setTimeout(() => window.removeEventListener("click", stop, true), 0);
    const { clientX, clientY } = activatorEvent as MouseEvent;
    pointer.current = { x: clientX, y: clientY };
    const id = String(active.id);
    const row = document.querySelector<HTMLElement>(`[data-row="${id}"]`);
    const body = row?.querySelector("[data-row-body]");
    if (!row || !body) return;
    const outer = row.getBoundingClientRect();
    const inner = body.getBoundingClientRect();
    // Copied now, before the row left behind turns into an empty slot.
    setLifted({ id, row: body.cloneNode(true), left: inner.left - outer.left, right: outer.right - inner.right });
  }, []);

  const onDragCancel = useCallback(() => {
    releaseClick.current();
    setLifted(null);
    setTarget(null);
  }, []);

  const onDragEnd = useCallback(() => {
    const id = lifted?.id;
    const drop = update();
    const card = document.querySelector("[data-lifted-row]");
    onDragCancel();
    if (id && drop) onDrop(id, drop, card);
  }, [lifted, update, onDragCancel, onDrop]);

  return {
    lifted,
    target,
    context: { sensors, onDragStart, onDragMove: () => void update(), onDragEnd, onDragCancel },
  };
}
