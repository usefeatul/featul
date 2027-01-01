import { EditorTip } from "../ui/editor-tip";
import { Button } from "@featul/ui/components/button";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@featul/ui/components/popover";
import { Separator } from "@featul/ui/components/separator";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@featul/ui/components/tooltip";
import { overlayDialogClass, overlayInnerClass, overlayRoundedClass, overlayRoundedInnerClass } from "@featul/ui/lib/overlay";
import { cn } from "@featul/ui/lib/utils";
import { useCurrentEditor } from "@tiptap/react";
import {
	CheckIcon,
	ExternalLinkIcon,
	Link,
	Maximize2,
	TrashIcon,
} from "lucide-react";
import type { FormEventHandler } from "react";
import { useEffect, useRef, useState } from "react";
import { getSafeHttpUrlFromString } from "../../lib/safe-url";

export type EditorLinkSelectorProps = {
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
};

/**
 * Link Selector Component
 *
 * A popover component for adding, editing, or removing links from selected text.
 * Opens a popover with an input field to enter a URL. If text is already linked,
 * shows a delete button to remove the link.
 *
 * @example
 * ```tsx
 * <EditorLinkSelector />
 * <EditorLinkSelector open={isOpen} onOpenChange={setIsOpen} />
 * ```
 */
export const EditorLinkSelector = ({
	open,
	onOpenChange,
}: EditorLinkSelectorProps) => {
	const { editor } = useCurrentEditor();
	const [url, setUrl] = useState<string>("");
	const [openInNewTab, setOpenInNewTab] = useState(true);
	const inputReference = useRef<HTMLInputElement>(null);

	const getUrlFromString = (text: string): string | null =>
		getSafeHttpUrlFromString(text);

	useEffect(() => {
		if (open) {
			// Reset URL to current link href when popover opens
			const linkAttributes = editor?.getAttributes("link") ?? {};
			const href = linkAttributes.href ?? "";
			const target = linkAttributes.target ?? "_blank";
			setUrl(href);
			setOpenInNewTab(target === "_blank");
			inputReference.current?.focus();
		}
	}, [open, editor]);

	if (!editor) {
		return null;
	}

	const handleSubmit: FormEventHandler<HTMLFormElement> = (event) => {
		event.preventDefault();

		const href = getUrlFromString(url);

		if (href) {
			editor
				.chain()
				.focus()
				.setLink({
					href,
					target: openInNewTab ? "_blank" : "_self",
				})
				.run();
			onOpenChange?.(false);
		}
	};

	return (
		<Popover modal onOpenChange={onOpenChange} open={open}>
			<PopoverTrigger asChild>
				<Button
					className="h-8.5 min-w-[4.75rem] gap-1.5 rounded-md border-none px-2.5"
					size="sm"
					variant="plain"
				>
					<Link size={14} />
					<span
						className={cn(
							"text-sm font-medium leading-none underline decoration-text-muted underline-offset-4",
							{
								"text-primary": editor.isActive("link"),
							},
						)}
					>
						Link
					</span>
				</Button>
			</PopoverTrigger>
			<PopoverContent
				unstyled
				align="start"
				onOpenAutoFocus={(event) => event.preventDefault()}
				sideOffset={8}
				className={cn(
					overlayDialogClass,
					overlayRoundedClass,
					"z-[100] flex w-fit flex-col gap-2 text-popover-foreground outline-hidden",
					"data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
				)}
			>
				<div className="flex items-center gap-2 px-2 py-0.5 text-sm font-normal">
					<Link className="size-3.5 text-primary" />
					Link
				</div>
				<div className={cn(overlayInnerClass, overlayRoundedInnerClass, "flex items-center p-1")}>
					<form className="flex items-center gap-0.5" onSubmit={handleSubmit}>
						<input
							aria-label="Link URL"
							className="h-8.5 min-w-[220px] flex-1 rounded-md border border-border/70 bg-background px-2.5 text-sm leading-none outline-none ml-1"
							onChange={(event) => setUrl(event.target.value)}
							placeholder="Paste or type link"
							ref={inputReference}
							type="text"
							value={url}
						/>
						{editor.getAttributes("link").href ? (
							<>
								<EditorTip label="Save link">
									<Button
										className="h-8.5 w-8.5 rounded-md px-0"
										onClick={() => {
											const href = getUrlFromString(url);
											if (href) {
												editor
													.chain()
													.focus()
													.setLink({
														href,
														target: openInNewTab ? "_blank" : "_self",
													})
													.run();
												onOpenChange?.(false);
											}
										}}
										size="sm"
										type="button"
										variant="plain"
									>
										<CheckIcon size={14} />
									</Button>
								</EditorTip>
								<EditorTip label="Remove link">
									<Button
										className="h-8.5 w-8.5 rounded-md px-0 text-destructive hover:text-destructive"
										onClick={() => {
											editor.chain().focus().unsetLink().run();
											onOpenChange?.(false);
										}}
										size="sm"
										type="button"
										variant="plain"
									>
										<TrashIcon size={14} />
									</Button>
								</EditorTip>
							</>
						) : (
							<EditorTip label="Save link">
								<Button
									className="h-8.5 w-8.5 rounded-md px-0"
									onClick={() => {
										const href = getUrlFromString(url);
										if (href) {
											editor
												.chain()
												.focus()
												.setLink({
													href,
													target: openInNewTab ? "_blank" : "_self",
												})
												.run();
											onOpenChange?.(false);
										}
									}}
									size="sm"
									type="button"
									variant="plain"
								>
									<CheckIcon size={14} />
								</Button>
							</EditorTip>
						)}
						<Separator
							className="mx-1 h-full min-h-[1.5rem] w-[1px]"
							orientation="vertical"
						/>
						<Tooltip>
							<TooltipTrigger asChild>
								<Button
									className={cn(
										"h-8.5 w-8.5 rounded-md px-0",
										openInNewTab
											? "bg-muted text-foreground"
											: "text-muted-foreground hover:text-foreground",
									)}
									onClick={() => setOpenInNewTab(!openInNewTab)}
									size="sm"
									type="button"
									variant="plain"
								>
									<Maximize2 size={14} />
								</Button>
							</TooltipTrigger>
							<TooltipContent className="z-[140]" side="top" sideOffset={10}>
								<p>{openInNewTab ? "Opens in new tab" : "Opens in same tab"}</p>
							</TooltipContent>
						</Tooltip>
						<Tooltip>
							<TooltipTrigger asChild>
								<Button
									className="h-8.5 w-8.5 rounded-md px-0"
									disabled={!url || !getUrlFromString(url)}
									onClick={() => {
										const href =
											getUrlFromString(url) ||
											editor.getAttributes("link").href;
										if (href) {
											window.open(href, "_blank", "noopener,noreferrer");
										}
									}}
									size="sm"
									type="button"
									variant="plain"
								>
									<ExternalLinkIcon size={14} />
								</Button>
							</TooltipTrigger>
							<TooltipContent className="z-[140]" side="top" sideOffset={10}>
								<p>Open link</p>
							</TooltipContent>
						</Tooltip>
					</form>
				</div>
			</PopoverContent>
		</Popover>
	);
};
