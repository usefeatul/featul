"use client";

import * as React from "react";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { AnimatePresence, animate, usePresence, useReducedMotion } from "framer-motion";

import { cn } from "@featul/ui/lib/utils";

/*
 * Glossy tab tooltip (Paper "Tooltip · 5 Tab · glossy + motion", option C).
 * Above or below a small trigger, the tip grows out of it: a tab outlines the trigger and
 * joins the tip with curved inner corners, drawn as one SVG outline. Beside a trigger, or on a
 * big one, it is the same glossy surface without the tab. It opens with a short unroll, slides
 * across when the pointer moves to the next trigger on the same row, and fades out fast.
 */

type Side = "top" | "bottom" | "left" | "right" | "inline-start" | "inline-end";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const GLIDE = { type: "spring", stiffness: 520, damping: 38, mass: 0.6 } as const;
/** Largest trigger that gets a tab; bigger ones (rows, cards) get a plain tip. */
const TAB_MAX_WIDTH = 160;
const TAB_MAX_HEIGHT = 44;
const BODY_RADIUS = 10;
const JOINT_RADIUS = 6;

const InsideProvider = React.createContext(false);

type TooltipProviderProps = React.PropsWithChildren<
	{
		delayDuration?: number;
	} & Omit<React.ComponentProps<typeof BaseTooltip.Provider>, "delay">
>;

function TooltipProvider({
	delayDuration = 150,
	children,
	...props
}: TooltipProviderProps) {
	return (
		<InsideProvider.Provider value>
			<BaseTooltip.Provider
				data-slot="tooltip-provider"
				delay={delayDuration}
				{...props}
			>
				{children}
			</BaseTooltip.Provider>
		</InsideProvider.Provider>
	);
}

type TipState = {
	open: boolean;
	triggerRef: React.RefObject<HTMLElement | null>;
};

const TipContext = React.createContext<TipState | null>(null);

function Tooltip({
	open: openProp,
	defaultOpen = false,
	onOpenChange,
	...props
}: React.ComponentProps<typeof BaseTooltip.Root>) {
	const inside = React.useContext(InsideProvider);
	const [ownOpen, setOwnOpen] = React.useState(defaultOpen);
	const open = openProp ?? ownOpen;
	const triggerRef = React.useRef<HTMLElement | null>(null);

	const handleOpenChange = React.useCallback(
		(...args: Parameters<NonNullable<typeof onOpenChange>>) => {
			setOwnOpen(args[0]);
			onOpenChange?.(...args);
		},
		[onOpenChange],
	);

	const state = React.useMemo(() => ({ open, triggerRef }), [open]);

	const root = (
		<TipContext.Provider value={state}>
			<BaseTooltip.Root
				data-slot="tooltip"
				open={open}
				onOpenChange={handleOpenChange}
				{...props}
			/>
		</TipContext.Provider>
	);

	// One shared provider (set in the app) lets the next tip open at once and glide over.
	return inside ? root : <TooltipProvider>{root}</TooltipProvider>;
}

type BaseTriggerProps = React.ComponentPropsWithoutRef<
	typeof BaseTooltip.Trigger
>;

type TooltipTriggerProps = BaseTriggerProps & {
	asChild?: boolean;
	children?: React.ReactNode;
	ref?: React.Ref<HTMLElement>;
};

function TooltipTrigger({
	asChild,
	children,
	render: _render,
	ref,
	...props
}: TooltipTriggerProps) {
	const tip = React.useContext(TipContext);
	const setRef = React.useCallback(
		(node: HTMLElement | null) => {
			if (tip) tip.triggerRef.current = node;
			if (typeof ref === "function") ref(node);
			else if (ref) (ref as React.RefObject<HTMLElement | null>).current = node;
		},
		[tip, ref],
	);

	if (asChild) {
		return (
			<BaseTooltip.Trigger
				data-slot="tooltip-trigger"
				ref={setRef}
				{...props}
				render={React.Children.only(children) as React.ReactElement}
			/>
		);
	}

	return (
		<BaseTooltip.Trigger data-slot="tooltip-trigger" ref={setRef} {...props}>
			{children}
		</BaseTooltip.Trigger>
	);
}

type TooltipContentProps = React.ComponentPropsWithoutRef<
	typeof BaseTooltip.Popup
> & {
	sideOffset?: number;
	side?: React.ComponentPropsWithoutRef<typeof BaseTooltip.Positioner>["side"];
	align?: React.ComponentPropsWithoutRef<
		typeof BaseTooltip.Positioner
	>["align"];
};

function TooltipContent(props: TooltipContentProps) {
	const tip = React.useContext(TipContext);
	return (
		<AnimatePresence>
			{tip?.open ? (
				<TipPopup key="tip" triggerRef={tip.triggerRef} {...props} />
			) : null}
		</AnimatePresence>
	);
}

/* ---------- shape ---------- */

type Shape = {
	width: number;
	height: number;
	side: Side;
	/** The trigger's box relative to the tip's left edge; null draws a plain tip. */
	tab: {
		x: number;
		width: number;
		height: number;
		/** Corner radii: `outer` at the tab's free end, `joint` where it meets the tip. */
		outerL: number;
		outerR: number;
		jointL: number;
		jointR: number;
	} | null;
};

/** The last tip that closed, so the next one on the same row can slide over from it. */
let lastClosed: {
	left: number;
	top: number;
	side: Side;
	tabbed: boolean;
	at: number;
	hide: () => void;
} | null = null;

function isVertical(side: Side | undefined) {
	return side === undefined || side === "top" || side === "bottom";
}

/** A corner radius that fits the tab. */
function fitRadius(tab: NonNullable<Shape["tab"]>, r: number) {
	return Math.max(0, Math.min(r, (tab.width - 1) / 2, tab.height / 2));
}

type Corner = "TopLeft" | "TopRight" | "BottomLeft" | "BottomRight";

/**
 * The element whose shape you see: a plain wrapper that exactly covers one child (a span around a
 * button, so a disabled button still has a tip) hands over to that child.
 */
function visibleShape(trigger: HTMLElement) {
	let el = trigger;
	for (let depth = 0; depth < 3; depth += 1) {
		const child = el.children.length === 1 ? (el.children[0] as HTMLElement) : null;
		if (!child) break;
		const css = getComputedStyle(el);
		if (parseFloat(css.borderTopLeftRadius) || parseFloat(css.borderTopRightRadius)) break;
		const a = el.getBoundingClientRect();
		const b = child.getBoundingClientRect();
		const covers =
			Math.abs(a.left - b.left) < 1 &&
			Math.abs(a.right - b.right) < 1 &&
			Math.abs(a.top - b.top) < 1 &&
			Math.abs(a.bottom - b.bottom) < 1;
		if (!covers) break;
		el = child;
	}
	return el;
}

/**
 * How round one corner of the trigger looks: its own radius, or, for a square button clipped by a
 * rounded group (the split New button's caret), the group's radius at that shared corner.
 */
function cornerRadius(trigger: HTMLElement, corner: Corner) {
	const own = parseFloat(getComputedStyle(visibleShape(trigger))[`border${corner}Radius`]) || 0;
	if (own >= 1) return own;
	const t = trigger.getBoundingClientRect();
	let el = trigger.parentElement;
	for (let depth = 0; el && depth < 3; depth += 1, el = el.parentElement) {
		const css = getComputedStyle(el);
		if (css.overflow === "visible" && css.overflowX === "visible") continue;
		const a = el.getBoundingClientRect();
		const sharesX = corner.endsWith("Left") ? Math.abs(a.left - t.left) < 1 : Math.abs(a.right - t.right) < 1;
		const sharesY = corner.startsWith("Top") ? Math.abs(a.top - t.top) < 1 : Math.abs(a.bottom - t.bottom) < 1;
		if (!sharesX || !sharesY) return own;
		const r = parseFloat(css[`border${corner}Radius`]) || 0;
		if (r >= 1) return r;
	}
	return own;
}

/** Outline and fill paths for the tip, with the tab on the trigger's side. */
function shapePaths({ width: W, height: H, side, tab }: Shape) {
	const s = 0.5; // half the 1px edge, so it lands on whole pixels
	if (!tab) {
		const r = Math.min(BODY_RADIUS, H / 2);
		const d = `M${s + r} ${s}H${W - s - r}A${r} ${r} 0 0 1 ${W - s} ${s + r}V${H - s - r}A${r} ${r} 0 0 1 ${W - s - r} ${H - s}H${s + r}A${r} ${r} 0 0 1 ${s} ${H - s - r}V${s + r}A${r} ${r} 0 0 1 ${s + r} ${s}Z`;
		return { outline: d, body: d, total: H };
	}

	const th = tab.height;
	const total = th + H;
	// Draw with the tab on top, then mirror for a tip that sits above its trigger.
	const flip = side === "top";
	const y = (v: number) => (flip ? total - v : v);
	const sw = (sweep: 0 | 1) => (flip ? 1 - sweep : sweep);
	const P = (x: number, v: number) => `${x} ${y(v)}`;
	const A = (r: number, sweep: 0 | 1, x: number, v: number) =>
		r > 0 ? `A${r} ${r} 0 0 ${sw(sweep)} ${P(x, v)}` : `L${P(x, v)}`;

	const x0 = s;
	const x1 = W - s;
	const tx0 = Math.max(x0, tab.x + s);
	const tx1 = Math.min(x1, tab.x + tab.width - s);
	const top = s; // top of the tab
	const bt = th + s; // top of the body
	const bb = total - s; // bottom of the body

	const ol = fitRadius(tab, tab.outerL);
	const or = fitRadius(tab, tab.outerR);
	const jl = fitRadius(tab, tab.jointL);
	const jr = fitRadius(tab, tab.jointR);
	const R = Math.min(BODY_RADIUS, H / 2);
	const gapL = tx0 - x0;
	const gapR = x1 - tx1;
	const fl = Math.min(JOINT_RADIUS, gapL);
	const cl = Math.min(R, Math.max(0, gapL - fl));
	const fr = Math.min(JOINT_RADIUS, gapR);
	const cr = Math.min(R, Math.max(0, gapR - fr));

	const rightAndBody = [
		`V${y(bt - fr)}`,
		A(fr, 0, tx1 + fr, bt),
		`H${x1 - cr}`,
		A(cr, 1, x1, bt + cr),
		`V${y(bb - R)}`,
		A(R, 1, x1 - R, bb),
		`H${x0 + R}`,
		A(R, 1, x0, bb - R),
		`V${y(bt + cl)}`,
		A(cl, 1, x0 + cl, bt),
		`H${tx0 - fl}`,
		A(fl, 0, tx0, bt - fl),
	].join("");

	const outline = [
		`M${P(tx0, top + ol)}`,
		A(ol, 1, tx0 + ol, top),
		`H${tx1 - or}`,
		A(or, 1, tx1, top + or),
		rightAndBody,
		"Z",
	].join("");

	// The body plus its curved joints; the tab stays see-through over the trigger.
	const body = [`M${P(tx1, bt)}`, rightAndBody, `V${y(bt)}`, "Z"].join("");

	// The hover under the tab is rounded where it meets the tip too; fill those corners with the tip.
	const wedges = [
		jl > 0 ? `M${P(tx0, bt - jl)}${A(jl, 0, tx0 + jl, bt)}L${P(tx0, bt)}Z` : "",
		jr > 0 ? `M${P(tx1 - jr, bt)}${A(jr, 0, tx1, bt - jr)}L${P(tx1, bt)}Z` : "",
	].join("");

	return { outline, body: body + wedges, total };
}

function TipShape({ shape }: { shape: Shape }) {
	const id = React.useId().replace(/:/g, "");
	const { outline, body, total } = shapePaths(shape);
	const th = shape.tab?.height ?? 0;
	const bodyTop = shape.tab && shape.side === "bottom" ? th : 0;

	return (
		<svg
			aria-hidden
			width={shape.width}
			height={total}
			viewBox={`0 0 ${shape.width} ${total}`}
			className={cn(
				"pointer-events-none absolute left-0 -z-10 overflow-visible",
				"[filter:drop-shadow(0_1px_1px_rgb(0_0_0/0.06))_drop-shadow(0_6px_10px_rgb(0_0_0/0.09))] dark:[filter:drop-shadow(0_1px_2px_rgb(0_0_0/0.4))_drop-shadow(0_6px_12px_rgb(0_0_0/0.45))]",
			)}
			style={{ top: shape.tab && shape.side === "bottom" ? -th : 0 }}
		>
			<defs>
				<linearGradient
					id={`${id}-fill`}
					gradientUnits="userSpaceOnUse"
					x1="0"
					x2="0"
					y1={bodyTop}
					y2={bodyTop + shape.height}
				>
					<stop offset="0" style={{ stopColor: "var(--tip-from)" }} />
					<stop offset="1" style={{ stopColor: "var(--tip-to)" }} />
				</linearGradient>
			</defs>
			<path d={body} fill={`url(#${id}-fill)`} />
			<path
				d={outline}
				fill="none"
				strokeWidth={1}
				style={{ stroke: "var(--tip-edge)" }}
			/>
		</svg>
	);
}

/* ---------- popup ---------- */

function TipPopup({
	className,
	sideOffset = 6,
	side,
	align,
	children,
	style,
	triggerRef,
	...props
}: TooltipContentProps & { triggerRef: React.RefObject<HTMLElement | null> }) {
	const [isPresent, safeToRemove] = usePresence();
	const reduceMotion = useReducedMotion();
	const popupRef = React.useRef<HTMLDivElement | null>(null);
	const [shape, setShape] = React.useState<Shape | null>(null);
	const shapeRef = React.useRef<Shape | null>(null);

	// Decided once, before placing: a small trigger above or below gets the tab.
	const [tabbed] = React.useState(() => {
		const el = triggerRef.current;
		if (!el || !isVertical(side)) return false;
		const r = el.getBoundingClientRect();
		return r.width > 0 && r.width <= TAB_MAX_WIDTH && r.height <= TAB_MAX_HEIGHT;
	});

	const measure = React.useCallback((): Shape | null => {
		const popup = popupRef.current;
		const positioner = popup?.parentElement;
		if (!popup || !positioner) return null;
		const width = popup.offsetWidth;
		const height = popup.offsetHeight;
		const placed = (popup.getAttribute("data-side") as Side | null) ?? side ?? "top";
		const trigger = triggerRef.current;
		let tab: Shape["tab"] = null;
		if (tabbed && trigger && (placed === "top" || placed === "bottom")) {
			const box = positioner.getBoundingClientRect();
			const anchor = trigger.getBoundingClientRect();
			const x = anchor.left - box.left;
			const touching =
				placed === "bottom"
					? Math.abs(anchor.bottom - box.top) < 2
					: Math.abs(anchor.top - box.bottom) < 2;
			if (touching && x > -1 && x + anchor.width < width + 1) {
				const outer = placed === "bottom" ? "Top" : "Bottom";
				const joint = placed === "bottom" ? "Bottom" : "Top";
				tab = {
					x,
					width: anchor.width,
					height: anchor.height,
					outerL: cornerRadius(trigger, `${outer}Left`),
					outerR: cornerRadius(trigger, `${outer}Right`),
					jointL: cornerRadius(trigger, `${joint}Left`),
					jointR: cornerRadius(trigger, `${joint}Right`),
				};
			}
		}
		return { width, height, side: placed, tab };
	}, [side, tabbed, triggerRef]);

	// Place, then open: unroll out of the trigger, or slide over from the tip that just closed.
	React.useLayoutEffect(() => {
		let frame = requestAnimationFrame(() => {
			frame = requestAnimationFrame(() => {
				const popup = popupRef.current;
				const next = measure();
				if (!popup || !next) return;
				shapeRef.current = next;
				setShape(next);

				const box = popup.parentElement!.getBoundingClientRect();
				const prev = lastClosed;
				const now = performance.now();
				if (
					!reduceMotion &&
					prev &&
					now - prev.at < 320 &&
					prev.tabbed &&
					next.tab &&
					prev.side === next.side &&
					Math.abs(prev.top - box.top) < 4 &&
					Math.abs(prev.left - box.left) < 240
				) {
					lastClosed = null;
					prev.hide();
					animate(
						popup,
						{ x: [prev.left - box.left, 0], opacity: [0.85, 1] },
						{ ...GLIDE, opacity: { duration: 0.12 } },
					);
					return;
				}

				if (reduceMotion) {
					animate(popup, { opacity: [0, 1] }, { duration: 0.12 });
					return;
				}

				if (next.tab) {
					const th = next.tab.height + 2;
					const from =
						next.side === "bottom"
							? `inset(${-th}px -24px ${next.height}px -24px)`
							: `inset(${next.height}px -24px ${-th}px -24px)`;
					const to =
						next.side === "bottom"
							? `inset(${-th}px -24px -24px -24px)`
							: `inset(-24px -24px ${-th}px -24px)`;
					animate(
						popup,
						{ opacity: [0, 1], clipPath: [from, to] },
						{ duration: 0.18, ease: EASE_OUT, opacity: { duration: 0.08 } },
					);
					return;
				}

				const nudge = { top: { y: [2, 0] }, bottom: { y: [-2, 0] }, left: { x: [2, 0] }, right: { x: [-2, 0] } }[
					next.side as "top" | "bottom" | "left" | "right"
				] ?? { y: [2, 0] };
				animate(popup, { opacity: [0, 1], ...nudge }, { duration: 0.15, ease: EASE_OUT });
			});
		});
		return () => cancelAnimationFrame(frame);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	// Redraw when the words change size.
	React.useEffect(() => {
		const popup = popupRef.current;
		if (!popup) return;
		const observer = new ResizeObserver(() => {
			if (!shapeRef.current) return;
			const next = measure();
			if (next) {
				shapeRef.current = next;
				setShape(next);
			}
		});
		observer.observe(popup);
		return () => observer.disconnect();
	}, [measure]);

	// Close: a quick fade toward the trigger, unless the next tip takes over first.
	React.useEffect(() => {
		if (isPresent) return;
		const popup = popupRef.current;
		const current = shapeRef.current;
		if (!popup || !current) {
			safeToRemove();
			return;
		}
		let done = false;
		const finish = () => {
			if (done) return;
			done = true;
			safeToRemove();
		};
		const box = popup.parentElement!.getBoundingClientRect();
		const toward = { top: { y: 2 }, bottom: { y: -2 }, left: { x: 2 }, right: { x: -2 } }[
			current.side as "top" | "bottom" | "left" | "right"
		] ?? {};
		const exit = animate(
			popup,
			reduceMotion ? { opacity: 0 } : { opacity: 0, ...toward },
			{ duration: 0.1, ease: "easeOut" },
		);
		const record = {
			left: box.left,
			top: box.top,
			side: current.side,
			tabbed: Boolean(current.tab),
			at: performance.now(),
			hide: () => {
				exit.stop();
				popup.style.opacity = "0";
				finish();
			},
		};
		lastClosed = record;
		exit.then(() => {
			if (lastClosed === record) lastClosed = { ...record, hide: () => {} };
			finish();
		});
	}, [isPresent, reduceMotion, safeToRemove, triggerRef]);

	return (
		<BaseTooltip.Portal keepMounted>
			{/* Fixed, not absolute: an open dialog locks the body (relative, overflow hidden,
			    no height), which would clip an absolute tooltip away. And above every dialog,
			    popover and menu (the editor's float highest, at 140). */}
			<BaseTooltip.Positioner
				positionMethod="fixed"
				className="isolate z-[150]"
				sideOffset={tabbed ? 0 : sideOffset}
				side={side}
				align={align ?? (tabbed ? "start" : "center")}
			>
				<BaseTooltip.Popup
					ref={popupRef}
					data-slot="tooltip-content"
					className={cn(
						"relative isolate w-fit max-w-[min(20rem,calc(100vw-1rem))] px-2.5 py-1 text-xs font-normal leading-5 text-popover-foreground whitespace-normal wrap-break-word outline-hidden opacity-0",
						className,
					)}
					style={{
						...(tabbed ? { minWidth: "var(--anchor-width)" } : null),
						...style,
					}}
					{...props}
				>
					{shape ? <TipShape shape={shape} /> : null}
					{children}
				</BaseTooltip.Popup>
			</BaseTooltip.Positioner>
		</BaseTooltip.Portal>
	);
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
