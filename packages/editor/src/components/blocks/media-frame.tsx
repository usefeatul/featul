import { DropdownMenuTrigger } from "@featul/ui/components/dropdown-menu";
import { cn } from "@featul/ui/lib/utils";
import { type ComponentProps, type ComponentType, type PointerEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { asWidth, type MediaAlign } from "../../extensions/shared/media";
import { EditorTip } from "../ui/editor-tip";
import {
	AlignCenterIcon,
	AlignLeftIcon,
	AlignRightIcon,
	CaptionIcon,
	type GlyphProps,
	MoreIcon,
	OpenIcon,
} from "../ui/glyphs";
import { Menu, MenuContent, MenuItem } from "../ui/menu";

const ALIGNS: { id: MediaAlign; label: string; icon: ComponentType<GlyphProps> }[] = [
	{ id: "left", label: "Left", icon: AlignLeftIcon },
	{ id: "center", label: "Center", icon: AlignCenterIcon },
	{ id: "right", label: "Right", icon: AlignRightIcon },
];

/** The dark bar over a hovered block. */
export const BlockBar = ({ open, children }: { open?: boolean; children: ReactNode }) => (
	<div
		className={cn(
			"absolute top-2 right-2 z-10 flex gap-0.5 rounded-[0.375rem] bg-white p-0.5 text-[#55534E] opacity-0 shadow-[0_0_0_1px_rgba(15,15,15,0.08),0_2px_6px_rgba(15,15,15,0.12)] transition-opacity group-hover/media:opacity-100 focus-within:opacity-100 dark:bg-[#252525] dark:text-[#D4D4D4] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.09),0_2px_6px_rgba(0,0,0,0.4)] [@media(hover:none)]:opacity-100",
			open && "opacity-100",
		)}
	>
		{children}
	</div>
);

const barButtonClass =
	"flex h-6 min-w-6.5 cursor-pointer items-center justify-center rounded-[0.25rem] border-0 bg-transparent p-0 text-inherit no-underline outline-none hover:bg-[#37352F]/[0.08] focus-visible:bg-[#37352F]/[0.08] data-[state=open]:bg-[#37352F]/[0.08] dark:hover:bg-white/[0.08] dark:focus-visible:bg-white/[0.08] dark:data-[state=open]:bg-white/[0.08]";

export const BarButton = ({ label, icon: Icon, ...props }: ComponentProps<"button"> & { label: string; icon: ComponentType<GlyphProps> }) => (
	<EditorTip label={label}>
		<button aria-label={label} className={barButtonClass} type="button" {...props}>
			<Icon size={14} />
		</button>
	</EditorTip>
);

export const BarLink = ({ label, icon: Icon, href }: { label: string; icon: ComponentType<GlyphProps>; href: string }) => (
	<EditorTip label={label}>
		<a aria-label={label} className={barButtonClass} href={href} rel="noopener noreferrer" target="_blank">
			<Icon size={14} />
		</a>
	</EditorTip>
);

export function BarMenu({
	label,
	icon,
	onOpenChange,
	children,
}: {
	label: string;
	icon: ComponentType<GlyphProps>;
	onOpenChange?: (open: boolean) => void;
	children: ReactNode;
}) {
	const Icon = icon;
	return (
		<Menu onOpenChange={onOpenChange}>
			<EditorTip label={label}>
				<DropdownMenuTrigger asChild>
					<button aria-label={label} className={barButtonClass} type="button">
						<Icon size={14} />
					</button>
				</DropdownMenuTrigger>
			</EditorTip>
			<MenuContent align="end">{children}</MenuContent>
		</Menu>
	);
}

type MediaFrameProps = {
	editable: boolean;
	width: number;
	align: MediaAlign;
	caption: string;
	onChange: (attrs: { width?: number; align?: MediaAlign; caption?: string }) => void;
	open?: { href: string; label: string };
	menu: ReactNode;
	children: ReactNode;
};

/** What images and videos share: width, alignment, side handles, the hover bar and a caption. */
export function MediaFrame({ editable, width, align, caption, onChange, open, menu, children }: MediaFrameProps) {
	const frame = useRef<HTMLElement>(null);
	const captionField = useRef<HTMLInputElement>(null);
	const [dragWidth, setDragWidth] = useState<number | null>(null);
	const [captioning, setCaptioning] = useState(false);
	const [menuOpen, setMenuOpen] = useState(false);

	useEffect(() => {
		if (captioning) captionField.current?.focus();
	}, [captioning]);

	const shown = dragWidth ?? width;
	const style = {
		width: `${shown}%`,
		marginLeft: align === "left" ? 0 : "auto",
		marginRight: align === "right" ? 0 : "auto",
	};

	const resize = (side: "left" | "right") => ({
		onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
			event.preventDefault();
			event.stopPropagation();
			const handle = event.currentTarget;
			const total = frame.current?.parentElement?.clientWidth ?? 1;
			const startX = event.clientX;
			// A centred block grows on both sides, so each pixel dragged counts twice.
			const scale = (align === "center" ? 200 : 100) / total;
			let next = width;
			handle.setPointerCapture(event.pointerId);
			const onMove = (move: globalThis.PointerEvent) => {
				const dx = side === "right" ? move.clientX - startX : startX - move.clientX;
				next = asWidth(Math.round(width + dx * scale));
				setDragWidth(next);
			};
			const onEnd = () => {
				handle.removeEventListener("pointermove", onMove);
				handle.removeEventListener("pointerup", onEnd);
				handle.removeEventListener("pointercancel", onEnd);
				setDragWidth(null);
				if (next !== width) onChange({ width: next });
			};
			handle.addEventListener("pointermove", onMove);
			handle.addEventListener("pointerup", onEnd);
			handle.addEventListener("pointercancel", onEnd);
		},
	});

	const current = ALIGNS.find((item) => item.id === align) ?? ALIGNS[1]!;

	return (
		<figure ref={frame} style={style}>
			<div className={cn("group/media relative", dragWidth !== null && "[&_iframe]:pointer-events-none")}>
				{children}
				{editable ? (
					<>
						{(["left", "right"] as const).map((side) => (
							<div
								aria-hidden="true"
								className={cn(
									"absolute inset-y-0 z-[5] flex w-4 cursor-ew-resize touch-none items-center justify-center opacity-0 transition-opacity group-hover/media:opacity-100",
									side === "left" ? "left-0" : "right-0",
									dragWidth !== null && "opacity-100",
								)}
								key={side}
								{...resize(side)}
							>
								<span className="h-15 max-h-1/2 w-1.5 rounded-full bg-white/80 shadow-[0_0_0_1px_rgba(15,15,15,0.5)]" />
							</div>
						))}
						<BlockBar open={menuOpen}>
							<BarMenu icon={current.icon} label="Align" onOpenChange={setMenuOpen}>
								{ALIGNS.map((item) => (
									<MenuItem
										checked={item.id === align}
										icon={item.icon}
										key={item.id}
										onSelect={() => onChange({ align: item.id })}
									>
										{item.label}
									</MenuItem>
								))}
							</BarMenu>
							<BarButton
								icon={CaptionIcon}
								label="Caption"
								onClick={() => {
									setCaptioning(true);
									captionField.current?.focus();
								}}
							/>
							{open ? <BarLink href={open.href} icon={OpenIcon} label={open.label} /> : null}
							<BarMenu icon={MoreIcon} label="More" onOpenChange={setMenuOpen}>
								{menu}
							</BarMenu>
						</BlockBar>
					</>
				) : null}
			</div>
			{editable && (caption || captioning) ? (
				<figcaption>
					<input
						aria-label="Caption"
						className="w-full border-0 bg-transparent p-0 text-inherit outline-none placeholder:text-[#A5A29A] dark:placeholder:text-[#6B6B6B]"
						onBlur={() => setCaptioning(false)}
						onChange={(event) => onChange({ caption: event.target.value })}
						onKeyDown={(event) => {
							if (event.key === "Enter" || event.key === "Escape") {
								event.preventDefault();
								event.stopPropagation();
								event.currentTarget.blur();
							}
						}}
						placeholder="Write a caption…"
						ref={captionField}
						value={caption}
					/>
				</figcaption>
			) : caption ? (
				<figcaption>{caption}</figcaption>
			) : null}
		</figure>
	);
}
