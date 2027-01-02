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
import { cn } from "@featul/ui/lib/utils";
import type { ComponentProps, ComponentType, ReactNode } from "react";
import { BLOCK_COLORS, type BlockColor, backgroundValue, textColorValue } from "../../lib/colors";
import { CheckIcon, type GlyphProps } from "./glyphs";

/** Notion's menu: a flat sheet with a hairline edge and a soft shadow. Shared by every block menu. */
export const menuSurfaceClass =
	"rounded-[8px]! [corner-shape:round]! border-0 bg-white bg-none text-[#37352F] shadow-[0_0_0_1px_rgba(15,15,15,0.06),0_3px_6px_rgba(15,15,15,0.08),0_9px_24px_rgba(15,15,15,0.14)] dark:bg-[#252525] dark:text-[#D4D4D4] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.09),0_3px_6px_rgba(0,0,0,0.2),0_9px_24px_rgba(0,0,0,0.4)]";

export const menuRowClass =
	"flex h-7 min-h-7 w-full shrink-0 cursor-pointer items-center gap-2 rounded-[0.25rem] [corner-shape:round] px-2 py-0 text-left text-sm whitespace-nowrap outline-hidden select-none";

/** The row under the pointer or the keyboard. */
export const menuRowActiveClass = "bg-[#37352F]/[0.06] dark:bg-white/[0.055]";

const rowFocusClass =
	"focus:bg-[#37352F]/[0.06] focus:shadow-none data-[state=open]:bg-[#37352F]/[0.06] data-[state=open]:shadow-none dark:focus:bg-white/[0.055] dark:focus:shadow-none dark:data-[state=open]:bg-white/[0.055] dark:data-[state=open]:shadow-none";

export const menuMutedClass = "text-[#787774] dark:text-[#9B9B9B]";

/** Every one-line field inside a block or a block menu. */
export const fieldClass =
	"h-7 w-full rounded-[0.25rem] border-0 bg-[#37352F]/[0.04] px-2 text-sm text-[#37352F] outline-none ring-1 ring-[#37352F]/[0.12] placeholder:text-[#A5A29A] focus:ring-[#2383E2] dark:bg-white/[0.05] dark:text-[#D4D4D4] dark:ring-white/[0.09] dark:placeholder:text-[#7F7F7F] dark:focus:ring-[#2383E2]";

export const Menu = (props: ComponentProps<typeof DropdownMenu>) => <DropdownMenu modal={false} {...props} />;

export const MenuContent = ({ className, ...props }: ComponentProps<typeof DropdownMenuContent>) => (
	<DropdownMenuContent
		align="start"
		className={cn(menuSurfaceClass, "overflow-y-auto", className)}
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
		{Icon ? <Icon className={cn("shrink-0", menuMutedClass)} size={16} /> : lead}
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
		className={cn(
			menuRowClass,
			rowFocusClass,
			danger && "text-[#E16259] focus:text-[#E16259] [&_svg]:!text-[#E16259]",
			className,
		)}
		{...props}
	>
		<RowBody checked={checked} icon={icon} lead={lead} shortcut={shortcut}>
			{children}
		</RowBody>
	</DropdownMenuItem>
);

export const MenuSub = ({ icon: Icon, label, children }: { icon: ComponentType<GlyphProps>; label: string; children: ReactNode }) => (
	<DropdownMenuSub>
		<DropdownMenuSubTrigger className={cn(menuRowClass, rowFocusClass, "pr-1 [&>svg:last-child]:size-3.5 [&>svg:last-child]:opacity-60")}>
			<Icon className={cn("shrink-0", menuMutedClass)} size={16} />
			<span className="flex-1 pr-4">{label}</span>
		</DropdownMenuSubTrigger>
		<DropdownMenuPortal>
			<DropdownMenuSubContent
				className={cn(menuSurfaceClass, "max-h-(--radix-dropdown-menu-content-available-height) overflow-y-auto")}
				sideOffset={6}
			>
				{children}
			</DropdownMenuSubContent>
		</DropdownMenuPortal>
	</DropdownMenuSub>
);

export const MenuLabel = ({ children }: { children: ReactNode }) => (
	<DropdownMenuLabel className={cn("px-2 pt-1 pb-1.5 text-xs font-medium", menuMutedClass)}>{children}</DropdownMenuLabel>
);

export const MenuSeparator = () => <DropdownMenuSeparator className="mx-0 bg-[#37352F]/[0.09] dark:bg-white/[0.07]" />;

const tileClass = "size-5 shrink-0 rounded-[0.25rem] ring-1 ring-inset ring-[#37352F]/[0.1] dark:ring-white/[0.1]";

/** Notion's two-part colour menu: letters in each text colour, then the backgrounds by name. */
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
					<div className="flex gap-0.5 px-1.5 pb-1">
						{[{ id: null, label: "Default" }, ...BLOCK_COLORS].map((color) => (
							<DropdownMenuItem
								aria-label={`${color.label} text`}
								className={cn(
									tileClass,
									rowFocusClass,
									"flex min-h-5 cursor-pointer justify-center p-0 text-xs font-medium outline-hidden [corner-shape:round]",
									text !== undefined && text === color.id && "ring-[#2383E2] dark:ring-[#2383E2]",
								)}
								key={color.label}
								onSelect={() => onText(color.id)}
								style={{ color: color.id ? textColorValue(color.id) : undefined }}
								title={color.label}
							>
								A
							</DropdownMenuItem>
						))}
					</div>
					<MenuSeparator />
					<MenuLabel>Background</MenuLabel>
				</>
			) : null}
			{[{ id: null, label: "Default" }, ...BLOCK_COLORS].map((color) => (
				<MenuItem
					checked={background !== undefined && background === color.id}
					key={color.label}
					lead={
						<span
							className={tileClass}
							style={{ backgroundColor: color.id ? backgroundValue(color.id) : undefined }}
						/>
					}
					onSelect={() => onBackground(color.id)}
				>
					{color.label}
				</MenuItem>
			))}
		</>
	);
}
