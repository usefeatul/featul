import { Popover, PopoverAnchor, PopoverContent } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import type { Editor } from "@tiptap/core";
import { useEffect, useRef, useState } from "react";
import { CALLOUT_ICON_EVENT, CALLOUT_ICONS } from "../../extensions/callout/callout";
import { EditorTip } from "../ui/editor-tip";
import { menuMutedClass, menuRowActiveClass, menuSurfaceClass } from "../ui/menu";

/** Opens under a callout's icon when it is clicked. */
export function CalloutIconMenu({ editor, container }: { editor: Editor; container: HTMLElement }) {
	const [pos, setPos] = useState<number | null>(null);
	const anchor = useRef<HTMLElement>(container);

	useEffect(() => {
		const onIcon = (event: Event) => {
			anchor.current = event.target as HTMLElement;
			setPos((event as CustomEvent<{ pos: number }>).detail.pos);
		};
		container.addEventListener(CALLOUT_ICON_EVENT, onIcon);
		return () => container.removeEventListener(CALLOUT_ICON_EVENT, onIcon);
	}, [container]);

	const node = pos === null ? null : editor.state.doc.nodeAt(pos);

	return (
		<Popover onOpenChange={(open) => !open && setPos(null)} open={!!node}>
			<PopoverAnchor virtualRef={anchor} />
			<PopoverContent
				align="start"
				className={cn(menuSurfaceClass, "grid w-max grid-cols-6 gap-0.5 p-1.5")}
				onCloseAutoFocus={(event) => event.preventDefault()}
				unstyled
			>
				{CALLOUT_ICONS.map((icon) => (
					<EditorTip key={icon.id} label={icon.label}>
						<button
							aria-label={icon.label}
							aria-pressed={node?.attrs.icon === icon.id}
							className={cn(
								"flex size-8 cursor-pointer items-center justify-center rounded-[0.25rem] outline-none hover:bg-[#37352F]/[0.06] focus-visible:bg-[#37352F]/[0.06] dark:hover:bg-white/[0.055] dark:focus-visible:bg-white/[0.055]",
								node?.attrs.icon === icon.id ? menuRowActiveClass : menuMutedClass,
							)}
							onClick={() => {
								if (pos !== null && node) {
									editor.view.dispatch(
										editor.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, icon: icon.id }),
									);
								}
								setPos(null);
							}}
							type="button"
						>
							<span className="callout-icon" data-icon={icon.id} />
						</button>
					</EditorTip>
				))}
			</PopoverContent>
		</Popover>
	);
}
