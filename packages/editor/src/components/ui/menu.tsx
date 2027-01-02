import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuPortal,
	DropdownMenuSeparator,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
} from "@featul/ui/components/dropdown-menu";
import { menuPressedClass, subtleOverlayShellClass } from "@featul/ui/lib/overlay";
import { cn } from "@featul/ui/lib/utils";
import type { ComponentProps, ComponentType, ReactNode } from "react";
import { BLOCK_COLORS, type BlockColor, backgroundValue, textColorValue } from "../../lib/colors";
import { EditorTip } from "./editor-tip";
import { CheckIcon, type GlyphProps } from "./glyphs";

/** The workspace's menu surface, for what isn't already a `DropdownMenuContent` or `PopoverContent list`. */
export const menuSurfaceClass = cn(subtleOverlayShellClass, "rounded-[1.125rem] [corner-shape:round]");

/** A workspace menu row, for lists that move their own highlight. */
export const menuRowClass =
	"menu-row flex min-h-7 w-full shrink-0 cursor-pointer items-center gap-1.5 rounded-[0.625rem] border-0 bg-transparent py-1.5 pr-3 pl-2 text-left text-[13px] text-inherit whitespace-nowrap outline-hidden select-none";

/** The row under the pointer or the keyboard. */
export const menuRowActiveClass = menuPressedClass;

export const menuMutedClass = "text-muted-foreground";

/** Around buttons that sit on a menu surface: no fill of their own, and pressed in like a row when hovered, open or on. */
export const menuButtonsClass =
	"[&_button]:bg-transparent dark:[&_button]:bg-transparent [&_button:is(:hover,[aria-expanded=true],[aria-pressed=true])]:bg-[color-mix(in_oklab,var(--popover),var(--foreground)_5%)] [&_button:is(:hover,[aria-expanded=true],[aria-pressed=true])]:shadow-[inset_0_1px_2px_rgba(0,0,0,0.07),inset_0_0_0_1px_rgba(0,0,0,0.03)] dark:[&_button:is(:hover,[aria-expanded=true],[aria-pressed=true])]:bg-black/[0.28] dark:[&_button:is(:hover,[aria-expanded=true],[aria-pressed=true])]:shadow-[inset_0_1px_2px_rgba(0,0,0,0.45),inset_0_0_0_1px_rgba(0,0,0,0.15)]";

/** A group's name inside a menu. */
export const menuLabelClass = "m-0 px-2 py-1.5 text-xs font-medium text-muted-foreground";

/** A line across the whole menu. */
export const menuRuleClass = "h-px shrink-0 bg-border/70 dark:bg-white/[0.07]";

/** A field inside a menu: bare, the menu is its frame. */
export const menuFieldClass =
	"block w-full border-0 bg-transparent px-3 py-2 text-[13px] text-inherit outline-none placeholder:text-muted-foreground";

/** Every one-line field inside a block. */
export const fieldClass =
	"h-7 w-full rounded-[0.25rem] border-0 bg-[#37352F]/[0.04] px-2 text-sm text-[#37352F] outline-none ring-1 ring-[#37352F]/[0.12] placeholder:text-[#A5A29A] focus:ring-[#2383E2] dark:bg-white/[0.05] dark:text-[#D4D4D4] dark:ring-white/[0.09] dark:placeholder:text-[#7F7F7F] dark:focus:ring-[#2383E2]";

export const Menu = (props: ComponentProps<typeof DropdownMenu>) => <DropdownMenu modal={false} {...props} />;

export const MenuContent = ({ className, ...props }: ComponentProps<typeof DropdownMenuContent>) => (
	<DropdownMenuContent
		align="start"
		className={cn("overflow-y-auto", className)}
		// The commands put the focus back in the page themselves.
		onCloseAutoFocus={(event) => event.preventDefault()}
		{...props}
	/>
);

type RowProps = {
	icon?: ComponentType<GlyphProps>;
	/** Stands in for the icon, e.g. a colour tile. */
	lead?: ReactNode;
	shortcut?: string;
	checked?: boolean;
	children: ReactNode;
};

const RowBody = ({ icon: Icon, lead, shortcut, checked, children }: RowProps) => (
	<>
		{Icon ? <Icon className="shrink-0" size={16} /> : lead}
		<span className="flex-1 pr-4">{children}</span>
		{shortcut ? <span className={cn("text-xs", menuMutedClass)}>{shortcut}</span> : null}
		{checked ? <CheckIcon className="shrink-0" size={14} /> : null}
	</>
);

export const MenuItem = ({
	icon,
	lead,
	shortcut,
	checked,
	danger,
	className,
	children,
	...props
}: Omit<ComponentProps<typeof DropdownMenuItem>, "children"> & RowProps & { danger?: boolean }) => (
	<DropdownMenuItem
		className={cn("whitespace-nowrap", className)}
		variant={danger ? "destructive" : "default"}
		{...props}
	>
		<RowBody checked={checked} icon={icon} lead={lead} shortcut={shortcut}>
			{children}
		</RowBody>
	</DropdownMenuItem>
);

export const MenuSub = ({ icon: Icon, label, children }: { icon: ComponentType<GlyphProps>; label: string; children: ReactNode }) => (
	<DropdownMenuSub>
		<DropdownMenuSubTrigger className="pr-1.5 whitespace-nowrap [&_svg]:text-muted-foreground focus:[&_svg]:text-foreground data-[state=open]:[&_svg]:text-foreground [&>svg:last-child]:size-3.5">
			<Icon className="shrink-0" size={16} />
			<span className="flex-1 pr-4">{label}</span>
		</DropdownMenuSubTrigger>
		<DropdownMenuPortal>
			<DropdownMenuSubContent
				className="max-h-(--radix-dropdown-menu-content-available-height) overflow-y-auto"
				sideOffset={6}
			>
				{children}
			</DropdownMenuSubContent>
		</DropdownMenuPortal>
	</DropdownMenuSub>
);

export const MenuLabel = DropdownMenuLabel;

export const MenuSeparator = DropdownMenuSeparator;

const SWATCHES = [{ id: null, label: "Default" }, ...BLOCK_COLORS];

/** One grid of the color menu. Each square's name is in its tooltip. */
const Swatches = ({
	name,
	current,
	onPick,
	letters,
}: {
	name: string;
	/** Left out when what is there now isn't known. */
	current?: BlockColor | null;
	onPick: (color: BlockColor | null) => void;
	letters?: boolean;
}) => (
	<div className="grid grid-cols-5 gap-1 px-1 pb-1">
		{SWATCHES.map(({ id, label }) => (
			<EditorTip key={label} label={label}>
				<DropdownMenuItem
					aria-current={current === id || undefined}
					aria-label={`${label} ${name}`}
					className={cn(
						"size-7 min-h-7 justify-center rounded-[0.5rem]! p-0 font-semibold ring-1 ring-inset ring-[#37352F]/[0.1] focus:ring-[#37352F]/[0.35] dark:ring-white/[0.1] dark:focus:ring-white/[0.35]",
						current === id && "ring-2 ring-[#2383E2] focus:ring-[#2383E2] dark:ring-[#2383E2] dark:focus:ring-[#2383E2]",
					)}
					onSelect={() => onPick(id)}
					style={
						id ? (letters ? { color: textColorValue(id) } : { backgroundColor: backgroundValue(id) }) : undefined
					}
				>
					{letters ? "A" : null}
				</DropdownMenuItem>
			</EditorTip>
		))}
	</div>
);

/** The color menu: letters in each text color, then the backgrounds. */
export function ColorMenuItems({
	text,
	background,
	onText,
	onBackground,
}: {
	text?: BlockColor | null;
	background?: BlockColor | null;
	onText?: (color: BlockColor | null) => void;
	onBackground: (color: BlockColor | null) => void;
}) {
	return (
		<>
			{onText ? (
				<>
					<MenuLabel>Text</MenuLabel>
					<Swatches current={text} letters name="text" onPick={onText} />
					<MenuSeparator />
				</>
			) : null}
			<MenuLabel>Background</MenuLabel>
			<Swatches current={background} name="background" onPick={onBackground} />
		</>
	);
}
