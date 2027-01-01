"use client";

import * as React from "react";
import { Switch as BaseSwitch } from "@base-ui/react/switch";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotionConfig,
  useTransform,
} from "framer-motion";

import { cn } from "@featul/ui/lib/utils";

/*
 * Tab thumb switch (Paper "Switch · tooltip twist · options", option 1).
 * The knob is a tab at the end of the track, a little taller than it, joined to the track top
 * with the tooltip's curved corner, so knob and track read as one poured shape.
 *
 * Motion: the knob's two edges move on their own springs. Pressing pushes the leading edge
 * toward where the knob will go; on toggle the leading edge springs there quickly and the
 * trailing edge follows a beat behind, so the knob stretches in flight and settles back to its
 * size as it lands. Neither edge ever moves backward, so the press flows straight into the
 * glide. The On colour runs up to the trailing edge, and the curved joint moves to the
 * knob's other side as it travels. The first paint never animates.
 *
 * Drag: past a few pixels the knob follows the pointer; let go and it lands on the nearer
 * side, toggling through the hidden input when that side differs, so onCheckedChange gets a
 * normal change event. The click that ends a drag is swallowed.
 *
 * Cursor: the pointing hand for hovering and clicking. The system closed hand (grabbing, as
 * the editor's block drag handle uses) shows only once the press turns into a grab: the
 * pointer moves past the drag threshold, or the press is held past GRAB_AFTER. It is set on
 * <html> for the rest of the hold, so it stays when the pointer leaves the switch mid-drag.
 */

type Size = "sm" | "default" | "lg";

type Geometry = {
  /** Whole switch, knob included. */
  width: number;
  height: number;
  /** The track sits at the bottom; the knob rises height − trackHeight above it. */
  trackHeight: number;
  knob: number;
  /** Track corners, and the knob's corners on the side that is flush with the track end. */
  radius: number;
  /** The knob's top corner on the side that faces the track. */
  innerRadius: number;
  /** The curved joint where the knob meets the track top. */
  joint: number;
};

const GEOMETRY: Record<Size, Geometry> = {
  sm: { width: 28, height: 16, trackHeight: 13, knob: 13, radius: 4, innerRadius: 1.25, joint: 1.25 },
  default: { width: 32, height: 20, trackHeight: 16, knob: 15, radius: 5, innerRadius: 1.5, joint: 1.5 },
  lg: { width: 44, height: 24, trackHeight: 19, knob: 19, radius: 6, innerRadius: 2, joint: 2 },
};

/** The edge in front: quick, no overshoot, so it never bumps past the track end. */
const LEAD = { type: "spring", stiffness: 640, damping: 42, mass: 0.6 } as const;
/** The edge behind: softer, so it trails and the knob stretches in flight. */
const TRAIL = { type: "spring", stiffness: 340, damping: 30, mass: 0.6 } as const;
const PRESS = { duration: 0.16, ease: [0.23, 1, 0.32, 1] } as const;
const RELEASE = { type: "spring", stiffness: 500, damping: 36, mass: 0.6 } as const;
/** How much wider the knob gets while pressed. */
const STRETCH = 1.25;
/** Pixels the pointer has to move before a press becomes a drag. */
const DRAG_START = 3;
/** A press held this long without moving is a grab, not a click (ms). */
const GRAB_AFTER = 250;

/** Shows the closed hand everywhere until the press ends (see globals.css). */
const grabbing = (on: boolean) => {
  if (on) document.documentElement.setAttribute("data-switch-grabbing", "");
  else document.documentElement.removeAttribute("data-switch-grabbing");
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const n = (v: number) => Math.round(v * 100) / 100;

/**
 * Knob outline between its left and right edges. The joint on each side scales with how far
 * the knob is from that end, so it sits on the inner side at rest and flips across during
 * the glide.
 */
function knobPath(g: Geometry, left: number, right: number) {
  const centre = (left + right) / 2;
  const p = Math.min(1, Math.max(0, (centre - g.knob / 2) / (g.width - g.knob)));
  const s = 0.5;
  const xl = left + s;
  const xr = right - s;
  const top = s;
  const bottom = g.height - s;
  const trackTop = g.height - g.trackHeight + s;
  const rise = trackTop - top;
  const jl = g.joint * p;
  const jr = g.joint * (1 - p);
  const rtl = Math.max(0, Math.min(lerp(g.radius, g.innerRadius, p), rise - jl));
  const rtr = Math.max(0, Math.min(lerp(g.innerRadius, g.radius, p), rise - jr));
  const rb = g.radius - s;

  return [
    `M${n(xl - jl)} ${n(trackTop)}`,
    `A${n(jl)} ${n(jl)} 0 0 0 ${n(xl)} ${n(trackTop - jl)}`,
    `V${n(top + rtl)}`,
    `A${n(rtl)} ${n(rtl)} 0 0 1 ${n(xl + rtl)} ${n(top)}`,
    `H${n(xr - rtr)}`,
    `A${n(rtr)} ${n(rtr)} 0 0 1 ${n(xr)} ${n(top + rtr)}`,
    `V${n(trackTop - jr)}`,
    `A${n(jr)} ${n(jr)} 0 0 0 ${n(xr + jr)} ${n(trackTop)}`,
    `H${n(xr)}`,
    `V${n(bottom - rb)}`,
    `A${n(rb)} ${n(rb)} 0 0 1 ${n(xr - rb)} ${n(bottom)}`,
    `H${n(xl + rb)}`,
    `A${n(rb)} ${n(rb)} 0 0 1 ${n(xl)} ${n(bottom - rb)}`,
    `V${n(trackTop)}`,
    "Z",
  ].join("");
}

/** Where the knob's edges sit when the switch is at rest. */
const rest = (on: boolean, geo: Geometry) =>
  on ? { left: geo.width - geo.knob, right: geo.width } : { left: 0, right: geo.knob };

type SwitchProps = React.ComponentProps<typeof BaseSwitch.Root> & {
  size?: Size | null;
};

function Switch({
  className,
  size,
  checked: checkedProp,
  defaultChecked = false,
  onCheckedChange,
  disabled,
  readOnly,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onClickCapture,
  inputRef: inputRefProp,
  style,
  ...props
}: SwitchProps) {
  const g = GEOMETRY[size ?? "default"];
  const reduceMotion = useReducedMotionConfig();
  const gradientId = `switch-knob-${React.useId().replace(/:/g, "")}`;

  const [ownChecked, setOwnChecked] = React.useState(defaultChecked);
  const checked = checkedProp ?? ownChecked;

  const left = useMotionValue(rest(checked, g).left);
  const right = useMotionValue(rest(checked, g).right);
  const geometry = React.useRef(g);
  geometry.current = g;
  const checkedRef = React.useRef(checked);
  checkedRef.current = checked;

  const d = useTransform([left, right], ([l, r]) =>
    knobPath(geometry.current, l as number, r as number),
  );
  // The On colour runs from the track's start to the knob's right edge: it pours in behind
  // the knob as it travels on, and the grey pours back in behind it on the way off.
  const fillWidth = right;
  const fillOpacity = useTransform(right, (r) => (r > geometry.current.knob + 0.5 ? 1 : 0));

  const first = React.useRef(true);
  React.useEffect(() => {
    const to = rest(checked, geometry.current);
    if (first.current || reduceMotion) {
      first.current = false;
      left.set(to.left);
      right.set(to.right);
      return;
    }
    // Turning on, the right edge leads; turning off, the left edge does.
    const a = animate(left, to.left, checked ? TRAIL : LEAD);
    const b = animate(right, to.right, checked ? LEAD : TRAIL);
    return () => {
      a.stop();
      b.stop();
    };
  }, [checked, reduceMotion, left, right, g]);

  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const setInputRef = React.useCallback(
    (node: HTMLInputElement | null) => {
      inputRef.current = node;
      if (typeof inputRefProp === "function") inputRefProp(node);
      else if (inputRefProp) inputRefProp.current = node;
    },
    [inputRefProp],
  );

  const drag = React.useRef<{
    id: number;
    startX: number;
    scale: number;
    from: number;
    active: boolean;
  } | null>(null);
  /** Set when a drag ended, so the window release and the trailing click leave it alone. */
  const dragEnded = React.useRef(false);
  const swallowClick = React.useRef(false);

  /** Springs both edges back to where they rest for `on`. */
  const settle = React.useCallback(
    (on: boolean) => {
      const to = rest(on, geometry.current);
      if (left.get() === to.left && right.get() === to.right) return;
      if (reduceMotion) {
        left.set(to.left);
        right.set(to.right);
        return;
      }
      animate(left, to.left, RELEASE);
      animate(right, to.right, RELEASE);
    },
    [left, right, reduceMotion],
  );

  const grabTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(grabTimer.current), []);

  const release = React.useCallback(() => {
    if (grabTimer.current !== undefined) {
      clearTimeout(grabTimer.current);
      grabTimer.current = undefined;
      grabbing(false);
    }
    if (dragEnded.current) {
      dragEnded.current = false;
      return;
    }
    // A toggle that follows this release takes over both edges with the glide.
    settle(checkedRef.current);
  }, [settle]);

  React.useEffect(() => {
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [release]);

  const endDrag = (event: React.PointerEvent<HTMLElement>, cancelled: boolean) => {
    const state = drag.current;
    if (!state || state.id !== event.pointerId) return;
    drag.current = null;
    if (!state.active) return;
    dragEnded.current = true;
    swallowClick.current = true;
    setTimeout(() => {
      swallowClick.current = false;
    }, 0);

    const geo = geometry.current;
    const was = checkedRef.current;
    const on = left.get() + geo.knob / 2 > geo.width / 2;
    if (cancelled || on === was || !inputRef.current) {
      settle(was);
      return;
    }
    inputRef.current.click();
    // If the owner does not take the change, put the knob back where it was.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (checkedRef.current === was) settle(was);
      }),
    );
  };

  return (
    <BaseSwitch.Root
      data-slot="switch"
      checked={checked}
      disabled={disabled}
      onCheckedChange={(next, details) => {
        setOwnChecked(next);
        onCheckedChange?.(next, details);
      }}
      readOnly={readOnly}
      inputRef={setInputRef}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        if (disabled || readOnly || event.button !== 0) return;
        const geo = geometry.current;
        const el = event.currentTarget;
        el.setPointerCapture?.(event.pointerId);
        // A quick press is a click and keeps the pointing hand; holding it turns into a grab.
        clearTimeout(grabTimer.current);
        grabTimer.current = setTimeout(() => grabbing(true), GRAB_AFTER);
        drag.current = {
          id: event.pointerId,
          startX: event.clientX,
          // Appearance text size zooms the page; measure instead of assuming 1:1.
          scale: el.getBoundingClientRect().width / geo.width || 1,
          from: rest(checkedRef.current, geo).left,
          active: false,
        };
        if (reduceMotion) return;
        const reach = geo.knob * (STRETCH - 1);
        // Stretch toward where the knob will go: the leading edge moves first.
        if (checkedRef.current) animate(left, geo.width - geo.knob - reach, PRESS);
        else animate(right, geo.knob + reach, PRESS);
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        const state = drag.current;
        if (!state || state.id !== event.pointerId) return;
        const dx = (event.clientX - state.startX) / state.scale;
        if (!state.active) {
          if (Math.abs(dx) < DRAG_START) return;
          state.active = true;
          clearTimeout(grabTimer.current);
          grabbing(true);
          left.stop();
          right.stop();
        }
        const geo = geometry.current;
        const x = Math.min(geo.width - geo.knob, Math.max(0, state.from + dx));
        left.set(x);
        right.set(x + geo.knob);
      }}
      onPointerUp={(event) => {
        onPointerUp?.(event);
        endDrag(event, false);
      }}
      onPointerCancel={(event) => {
        onPointerCancel?.(event);
        endDrag(event, true);
      }}
      onClickCapture={(event) => {
        onClickCapture?.(event);
        if (!swallowClick.current) return;
        swallowClick.current = false;
        event.preventDefault();
        event.stopPropagation();
      }}
      style={{ width: g.width, height: g.height, ...style }}
      className={cn(
        "group/switch peer relative inline-block shrink-0 cursor-pointer touch-pan-y select-none rounded-[6px] outline-none",
        "[--switch-on-from:#2bd468] [--switch-on-to:#1fb153] [--switch-on-edge:#16a34a] dark:[--switch-on-from:#22c55e] dark:[--switch-on-to:#18a049]",
        "focus-visible:ring-[3px] focus-visible:ring-[#22c55e]/40 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
        className,
      )}
      {...props}
    >
      {/* Recessed track, with the On colour poured over it. */}
      <span
        aria-hidden
        data-slot="switch-track"
        style={{ height: g.trackHeight, borderRadius: g.radius }}
        className="absolute inset-x-0 bottom-0 border border-black/[0.1] bg-muted bg-linear-to-b from-[color-mix(in_oklab,var(--muted),var(--foreground)_6%)] to-muted shadow-[inset_0_1px_2px_rgba(0,0,0,0.08)] transition-[filter] group-hover/switch:brightness-[0.98] dark:border-white/[0.08] dark:from-black/45 dark:to-black/25 dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)] dark:group-hover/switch:brightness-125"
      >
        <motion.span
          data-slot="switch-fill"
          style={{ width: fillWidth, opacity: fillOpacity, borderRadius: g.radius }}
          className="absolute -top-px -bottom-px -left-px border border-[var(--switch-on-edge)] bg-[var(--switch-on-to)] bg-linear-to-b from-[var(--switch-on-from)] to-[var(--switch-on-to)] shadow-[inset_0_1px_0_rgba(255,255,255,0.3)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
        />
      </span>
      {/* The knob: one outline that rises out of the track with a curved joint. */}
      <svg
        aria-hidden
        data-slot="switch-thumb"
        width={g.width}
        height={g.height}
        className="pointer-events-none absolute inset-0 overflow-visible drop-shadow-[0_1px_1px_rgba(0,0,0,0.14)]"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="[stop-color:#ffffff] dark:[stop-color:#f6f6f6]" />
            <stop offset="1" className="[stop-color:#f1f1f1] dark:[stop-color:#d4d4d4]" />
          </linearGradient>
        </defs>
        <motion.path
          d={d}
          fill={`url(#${gradientId})`}
          className="stroke-black/15 dark:stroke-black/40"
          strokeWidth={1}
        />
      </svg>
    </BaseSwitch.Root>
  );
}

export { Switch };
