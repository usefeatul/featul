import { Popover, PopoverAnchor, PopoverContent } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import type { Editor } from "@tiptap/core";
import type { ReactNode } from "react";
import { CALLOUT_ICON_EVENT, CALLOUT_ICONS } from "../../extensions/callout/callout";
import { BLOCK_COLORS, backgroundValue } from "../../lib/colors";
import { EditorTip } from "../ui/editor-tip";
import { menuMutedClass, menuRowActiveClass, menuSurfaceClass } from "../ui/menu";
import { useBlockPopover } from "./use-block-popover";

const Label = ({ children }: { children: ReactNode }) => (
	<p className={cn("m-0 px-1.5 pt-1 pb-1.5 text-xs font-medium", menuMutedClass)}>{children}</p>
);

/** Opens under a callout's icon when it is clicked: its icon and its background. Stays open, so both can be tried. */
export function CalloutIconMenu({ editor, container }: { editor: Editor; container: HTMLElement }) {
	const { node, anchor, setAttrs, close } = useBlockPopover({
		editor,
		container,
		event: CALLOUT_ICON_EVENT,
		selector: ":scope > .callout-icon-button",
	});

	return (
		<Popover onOpenChange={(open) => !open && close()} open={!!node}>
			<PopoverAnchor virtualRef={anchor} />
			<PopoverContent
				align="start"
				className={cn(menuSurfaceClass, "w-max p-1.5 outline-none")}
				onCloseAutoFocus={(event) => event.preventDefault()}
				onOpenAutoFocus={(event) => {
					// Focusing the first icon would open its tooltip over the heading.
					event.preventDefault();
					(event.currentTarget as HTMLElement).focus();
				}}
				unstyled
			>
				<Label>Icon</Label>
				<div className="grid grid-cols-6 gap-0.5">
					{CALLOUT_ICONS.map((icon) => (
						<EditorTip key={icon.id} label={icon.label}>
							<button
								aria-label={icon.label}
								aria-pressed={node?.attrs.icon === icon.id}
								className={cn(
									"flex size-8 cursor-pointer items-center justify-center rounded-[0.25rem] outline-none hover:bg-[#37352F]/[0.06] focus-visible:bg-[#37352F]/[0.06] dark:hover:bg-white/[0.055] dark:focus-visible:bg-white/[0.055]",
									node?.attrs.icon === icon.id ? menuRowActiveClass : menuMutedClass,
								)}
								onClick={() => setAttrs({ icon: icon.id })}
								type="button"
							>
								<span className="callout-icon" data-icon={icon.id} />
							</button>
						</EditorTip>
					))}
				</div>
				<div className="-mx-1.5 my-1.5 h-px bg-[#37352F]/[0.09] dark:bg-white/[0.07]" />
				<Label>Background</Label>
				<div className="grid grid-cols-5 gap-1.5 px-1.5 pb-1">
					{[{ id: null, label: "Default" }, ...BLOCK_COLORS].map((color) => {
						const on = (node?.attrs.color ?? null) === color.id;
						return (
							<EditorTip key={color.label} label={color.label}>
								<button
									aria-label={`${color.label} background`}
									aria-pressed={on}
									className={cn(
										"h-7 cursor-pointer rounded-[0.25rem] outline-none ring-1 ring-inset focus-visible:ring-2 focus-visible:ring-[#2383E2]",
										on
											? "ring-2 ring-[#2383E2]"
											: "ring-[#37352F]/[0.1] hover:ring-[#37352F]/[0.3] dark:ring-white/[0.1] dark:hover:ring-white/[0.3]",
									)}
									onClick={() => setAttrs({ color: color.id })}
									style={{ backgroundColor: color.id ? backgroundValue(color.id) : undefined }}
									type="button"
								/>
							</EditorTip>
						);
					})}
				</div>
			</PopoverContent>
		</Popover>
	);
}
