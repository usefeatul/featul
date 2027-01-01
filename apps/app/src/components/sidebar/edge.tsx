"use client";

import React from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { cn } from "@featul/ui/lib/utils";
import { PanelShortcutKeys } from "@/components/global/keys";
import { SIDEBAR_ARIA_SHORTCUTS } from "@/hooks/shortcut";

const TAB_WIDTH = 26;
const TAB_HEIGHT = 72;
/** How far the tab stays from the top and bottom, clear of the header and account rows. */
const EDGE_INSET = 56;
/** How much of the hover strip sits over the sidebar; the rest is over the page. */
const ZONE_INSIDE = 8;

// The website's square tab turned on its side: flared feet that run into the line,
// a flat face and rounded corners. x = 0.5 is the middle of the page's 1px border.
const TAB_OUTLINE =
  "M0.5 0C0.5 7 3.5 10 10 10H16Q23.5 10 23.5 17.5V54.5Q23.5 62 16 62H10C3.5 62 0.5 65 0.5 72";
// The fill starts at x = 0 so it covers the border where the tab stands out of it.
const TAB_FILL = `M0 0H0.5${TAB_OUTLINE.slice("M0.5 0".length)}H0Z`;
const CARET_COLLAPSE = "M15 31.2L10.2 36L15 40.8Z";
const CARET_EXPAND = "M10.6 31.2L15.4 36L10.6 40.8Z";

/**
 * The sidebar's collapse control. The line between the sidebar and the page grows a tab
 * wherever the pointer meets it, and the tab follows the pointer up and down.
 */
export default function SidebarEdge({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const zoneRef = React.useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [near, setNear] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const placed = React.useRef(false);
  const target = useMotionValue(0);
  const spring = useSpring(target, { stiffness: 520, damping: 42, mass: 0.6 });
  const y = reduceMotion ? target : spring;
  const shown = near || focused;
  const label = collapsed ? "Expand sidebar" : "Collapse sidebar";

  const place = React.useCallback(
    (offset: number, jump: boolean) => {
      const zone = zoneRef.current;
      if (!zone) return;
      const height = zone.getBoundingClientRect().height;
      const max = Math.max(EDGE_INSET, height - EDGE_INSET - TAB_HEIGHT);
      const next = Math.min(max, Math.max(EDGE_INSET, offset - TAB_HEIGHT / 2));
      target.set(next);
      // Arriving at the edge, the tab starts under the pointer instead of sliding over from where it was.
      if (jump) spring.jump(next);
      placed.current = true;
    },
    [spring, target],
  );

  const follow = (event: React.PointerEvent, jump: boolean) => {
    if (event.pointerType === "touch") return;
    const zone = zoneRef.current;
    if (!zone) return;
    place(event.clientY - zone.getBoundingClientRect().top, jump);
  };

  return (
    <div
      ref={zoneRef}
      // Above the page headers (z-40), which would otherwise cover the tab and its label; below dialogs (z-50).
      className="absolute inset-y-0 left-full z-[45] w-5"
      style={{ marginLeft: -ZONE_INSIDE }}
      onPointerEnter={(event) => {
        if (event.pointerType === "touch") return;
        follow(event, true);
        setNear(true);
      }}
      onPointerMove={(event) => follow(event, false)}
      onPointerLeave={() => setNear(false)}
    >
      <motion.button
        type="button"
        onClick={onToggle}
        onFocus={(event) => {
          if (!event.currentTarget.matches(":focus-visible")) return;
          if (!placed.current) {
            const zone = zoneRef.current;
            if (zone) place(zone.getBoundingClientRect().height / 2, true);
          }
          setFocused(true);
        }}
        onBlur={() => setFocused(false)}
        aria-label={label}
        aria-expanded={!collapsed}
        aria-controls="workspace-navigation"
        aria-keyshortcuts={SIDEBAR_ARIA_SHORTCUTS}
        initial={false}
        animate={
          reduceMotion
            ? { opacity: shown ? 1 : 0 }
            : { opacity: shown ? 1 : 0, scaleX: shown ? 1 : 0.3 }
        }
        transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
        style={{ y, left: ZONE_INSIDE, width: TAB_WIDTH, height: TAB_HEIGHT }}
        className={cn(
          "group/edge absolute top-0 origin-left cursor-pointer text-neutral-500 outline-none dark:text-neutral-400",
          "hover:text-foreground focus-visible:text-foreground",
          !shown && "pointer-events-none",
        )}
      >
        <svg
          aria-hidden
          width={TAB_WIDTH}
          height={TAB_HEIGHT}
          viewBox={`0 0 ${TAB_WIDTH} ${TAB_HEIGHT}`}
          className="block overflow-visible"
        >
          <path d={TAB_FILL} className="fill-sidebar" />
          <path
            d={TAB_OUTLINE}
            fill="none"
            strokeWidth={1}
            className="stroke-black/[0.09] group-focus-visible/edge:stroke-ring dark:stroke-white/[0.09]"
          />
          <path
            d={collapsed ? CARET_EXPAND : CARET_COLLAPSE}
            fill="currentColor"
            stroke="currentColor"
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
        </svg>
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute top-1/2 left-[34px] flex -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-lg bg-foreground px-2.5 py-1 text-xs leading-5 text-background",
            "shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_1px_2px_rgba(0,0,0,0.16),0_6px_16px_-4px_rgba(0,0,0,0.24)]",
            "[&_kbd]:border-background/20 [&_kbd]:bg-background/10 [&_kbd]:bg-none [&_kbd]:text-background/85 [&_kbd]:shadow-none",
            "opacity-0 transition-opacity duration-150 group-hover/edge:opacity-100 group-hover/edge:delay-500 group-focus-visible/edge:opacity-100",
          )}
        >
          {label}
          <PanelShortcutKeys shift />
        </span>
      </motion.button>
    </div>
  );
}
