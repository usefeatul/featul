import { Popover, PopoverAnchor, PopoverContent } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { type ComponentType, useEffect, useMemo, useRef, useState } from "react";
import { menuMutedClass, menuRowActiveClass, menuSurfaceClass } from "../../components/ui/menu";
import type { EditorSlashMenuProps, SuggestionItem } from "../../types";

/** The open menu's keyboard handling. The caret stays in the page, so keys arrive through the editor. */
let onMenuKey: ((event: KeyboardEvent) => boolean) | null = null;

/** Gives the arrows and Enter to the slash menu while it is open. True when it used the key. */
export const handleCommandNavigation = (event: KeyboardEvent): boolean => onMenuKey?.(event) ?? false;

const ruleClass = "border-t border-[#37352F]/[0.09] dark:border-white/[0.07]";

/** Notion's slash menu: blocks by group, each with a tile, a hint and what to type instead. */
export const EditorSlashMenu = ({ items, editor, range, clientRect, ready, onDismiss }: EditorSlashMenuProps) => {
	const [active, setActive] = useState(0);
	const list = useRef<HTMLDivElement>(null);

	const groups = useMemo(() => {
		const byName = new Map<string, SuggestionItem[]>();
		for (const item of items) {
			const name = item.group ?? "More";
			byName.set(name, [...(byName.get(name) ?? []), item]);
		}
		return Array.from(byName);
	}, [items]);
	// In the order shown, which is the order the arrows follow.
	const ordered = useMemo(() => groups.flatMap(([, group]) => group), [groups]);

	// biome-ignore lint/correctness/useExhaustiveDependencies: a new list starts at the top
	useEffect(() => setActive(0), [items]);

	const run = (item: SuggestionItem | undefined) => item?.command({ editor, range });

	useEffect(() => {
		if (!ready) return;
		const onKey = (event: KeyboardEvent) => {
			if (!ordered.length || event.isComposing) return false;
			if (event.key === "Enter") {
				event.preventDefault();
				run(ordered[active]);
				return true;
			}
			if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return false;
			event.preventDefault();
			const next = (active + (event.key === "ArrowDown" ? 1 : -1) + ordered.length) % ordered.length;
			setActive(next);
			// The first row brings its group's name back into view.
			if (next === 0) list.current?.scrollTo({ top: 0 });
			else list.current?.querySelectorAll('[role="option"]')[next]?.scrollIntoView({ block: "nearest" });
			return true;
		};
		onMenuKey = onKey;
		return () => {
			if (onMenuKey === onKey) onMenuKey = null;
		};
	});

	const rect = useRef(clientRect);
	rect.current = clientRect;
	const anchor = useRef({ getBoundingClientRect: () => rect.current?.() ?? new DOMRect() });

	if (!ready) return null;

	return (
		<Popover open>
			<PopoverAnchor virtualRef={anchor} />
			<PopoverContent
				align="start"
				className={cn(menuSurfaceClass, "w-max max-w-[calc(100vw-16px)] overflow-hidden")}
				id="slash-command"
				onCloseAutoFocus={(event) => event.preventDefault()}
				onPointerDownOutside={() => onDismiss?.()}
				// Radix takes Escape before the editor sees it.
				onEscapeKeyDown={() => onDismiss?.()}
				onOpenAutoFocus={(event) => event.preventDefault()}
				side="bottom"
				sideOffset={6}
				unstyled
				updatePositionStrategy="always"
			>
				<div
					aria-label="Blocks"
					className="max-h-[min(20rem,calc(var(--radix-popover-content-available-height)-2.25rem))] overflow-y-auto"
					ref={list}
					role="listbox"
				>
					{groups.map(([name, group], index) => (
						<div aria-label={name} className={cn("p-1", index > 0 && ruleClass)} key={name} role="group">
							<p className={cn("m-0 px-2 pt-1 pb-1.5 text-xs font-medium", menuMutedClass)}>{name}</p>
							{group.map((item) => {
								const at = ordered.indexOf(item);
								const Icon = item.icon as ComponentType<{ className?: string }>;
								return (
									<button
										aria-selected={at === active}
										className={cn(
											"flex h-11 w-full min-w-76 cursor-pointer items-center gap-2.5 rounded-[0.25rem] border-0 bg-transparent px-2 text-left text-inherit outline-none",
											at === active && menuRowActiveClass,
										)}
										key={item.title}
										onClick={() => run(item)}
										// Keeps the caret, and with it the typed "/", in the page.
										onMouseDown={(event) => event.preventDefault()}
										onMouseMove={() => setActive(at)}
										role="option"
										tabIndex={-1}
										type="button"
									>
										<span className="flex size-8 shrink-0 items-center justify-center rounded-[0.25rem] bg-white ring-1 ring-inset ring-[#37352F]/[0.12] dark:bg-white/[0.04] dark:ring-white/[0.09]">
											<Icon className="size-4" />
										</span>
										<span className="min-w-0 flex-1">
											<span className="block text-sm leading-[18px]">{item.title}</span>
											<span className={cn("block truncate text-xs leading-4", menuMutedClass)}>{item.description}</span>
										</span>
										{item.shortcut ? <span className={cn("pl-4 text-xs", menuMutedClass)}>{item.shortcut}</span> : null}
									</button>
								);
							})}
						</div>
					))}
					{ordered.length === 0 ? (
						<p className={cn("m-0 min-w-76 px-3 py-2.5 text-sm", menuMutedClass)}>No results</p>
					) : null}
				</div>
				<div className={cn("flex h-8 shrink-0 items-center justify-between px-3 text-xs", ruleClass, menuMutedClass)}>
					<span>Type '/' on the page</span>
					<span>esc</span>
				</div>
			</PopoverContent>
		</Popover>
	);
};
