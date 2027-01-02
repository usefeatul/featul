import { Popover, PopoverAnchor, PopoverContent } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import type { Editor } from "@tiptap/core";
import { CALLOUT_ICON_EVENT, CALLOUT_ICONS } from "../../extensions/callout/callout";
import { BLOCK_COLORS, backgroundValue } from "../../lib/colors";
import { EditorTip } from "../ui/editor-tip";
import { menuLabelClass, menuMutedClass, menuRowActiveClass, menuRuleClass } from "../ui/menu";
import { useBlockPopover } from "./use-block-popover";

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
				className="p-1"
				list
				onCloseAutoFocus={(event) => event.preventDefault()}
				onOpenAutoFocus={(event) => {
					// Focusing the first icon would open its tooltip over the heading.
					event.preventDefault();
					(event.currentTarget as HTMLElement).focus();
				}}
			>
				<p className={menuLabelClass}>Icon</p>
				<div className="grid grid-cols-6 gap-0.5">
					{CALLOUT_ICONS.map((icon) => (
						<EditorTip key={icon.id} label={icon.label}>
							<button
								aria-label={icon.label}
								aria-pressed={node?.attrs.icon === icon.id}
								className={cn(
									"flex size-8 cursor-pointer items-center justify-center rounded-[0.625rem] outline-none hover:bg-foreground/[0.05] focus-visible:bg-foreground/[0.05]",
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
				<div className={cn(menuRuleClass, "-mx-1 my-1")} />
				<p className={menuLabelClass}>Background</p>
				<div className="grid grid-cols-5 gap-1.5 px-2 pb-1.5">
					{[{ id: null, label: "Default" }, ...BLOCK_COLORS].map((color) => {
						const on = (node?.attrs.color ?? null) === color.id;
						return (
							<EditorTip key={color.label} label={color.label}>
								<button
									aria-label={`${color.label} background`}
									aria-pressed={on}
									className={cn(
										"h-7 cursor-pointer rounded-[0.5rem] outline-none ring-1 ring-inset focus-visible:ring-2 focus-visible:ring-[#2383E2]",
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
