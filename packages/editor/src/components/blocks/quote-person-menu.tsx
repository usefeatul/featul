import { Popover, PopoverAnchor, PopoverContent } from "@featul/ui/components/popover";
import type { Editor } from "@tiptap/core";
import { type KeyboardEvent, useRef } from "react";
import { asPersonText, QUOTE_PERSON_EVENT } from "../../extensions/callout/quote-person";
import { menuFieldClass, menuRuleClass } from "../ui/menu";
import { useBlockPopover } from "./use-block-popover";

/** Opens under a quote's last line: who said it. The quote updates while typing. */
export function QuotePersonMenu({ editor, container }: { editor: Editor; container: HTMLElement }) {
	const { node, anchor, setAttrs, close } = useBlockPopover({
		editor,
		container,
		event: QUOTE_PERSON_EVENT,
		selector: ":scope > .quote-person",
	});
	const role = useRef<HTMLInputElement>(null);

	const onEnter = (run: () => void) => (event: KeyboardEvent) => {
		if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
		event.preventDefault();
		run();
	};

	return (
		<Popover onOpenChange={(open) => !open && close()} open={!!node}>
			<PopoverAnchor virtualRef={anchor} />
			<PopoverContent
				align="start"
				aria-label="Who said it"
				list
				onCloseAutoFocus={(event) => event.preventDefault()}
			>
				<input
					aria-label="Name"
					className={`${menuFieldClass} w-56`}
					maxLength={120}
					onChange={(event) => setAttrs({ author: event.target.value })}
					onKeyDown={onEnter(() => role.current?.focus())}
					placeholder="Name"
					value={asPersonText(node?.attrs.author)}
				/>
				<div className={menuRuleClass} />
				<input
					aria-label="Role or company"
					className={`${menuFieldClass} w-56`}
					maxLength={120}
					onChange={(event) => setAttrs({ role: event.target.value })}
					onKeyDown={onEnter(close)}
					placeholder="Role or company"
					ref={role}
					value={asPersonText(node?.attrs.role)}
				/>
			</PopoverContent>
		</Popover>
	);
}
