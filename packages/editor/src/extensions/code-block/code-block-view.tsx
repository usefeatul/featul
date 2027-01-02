import { DropdownMenuTrigger } from "@featul/ui/components/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { TextSelection } from "@tiptap/pm/state";
import { NodeViewContent, type NodeViewProps, NodeViewWrapper } from "@tiptap/react";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { EditorTip } from "../../components/ui/editor-tip";
import {
	CaptionIcon,
	CaretDownIcon,
	CheckIcon,
	CopyIcon,
	LineNumbersIcon,
	MoreIcon,
	TrashIcon,
	WrapIcon,
} from "../../components/ui/glyphs";
import {
	fieldClass,
	Menu,
	MenuContent,
	MenuItem,
	menuMutedClass,
	menuRowActiveClass,
	menuRowClass,
	MenuSeparator,
	menuSurfaceClass,
} from "../../components/ui/menu";
import { deleteBlock } from "../../lib/blocks";
import { CODE_LANGUAGES, languageId, languageLabel, lineNumbers } from "./languages";

const COPIED_MS = 1500;

const buttonClass =
	"flex h-6 cursor-pointer items-center gap-1.5 rounded-[0.25rem] border-0 bg-transparent px-2 font-sans text-xs text-[#787774] outline-none hover:bg-[#37352F]/[0.06] focus-visible:bg-[#37352F]/[0.06] data-[state=open]:bg-[#37352F]/[0.06] dark:text-[#BDBDBD] dark:hover:bg-white/[0.07] dark:focus-visible:bg-white/[0.07] dark:data-[state=open]:bg-white/[0.07]";

/** Language, Copy and ··· show on hover; the code itself is all there is at rest. */
export function CodeBlockView({ node, editor, getPos, updateAttributes }: NodeViewProps) {
	const { language, wrap, lineNumbers: numbered, caption } = node.attrs;
	const [open, setOpen] = useState<"language" | "more" | null>(null);
	const [copied, setCopied] = useState(false);
	const [captioning, setCaptioning] = useState(false);
	const captionField = useRef<HTMLInputElement>(null);

	useEffect(() => {
		if (!copied) return;
		const timer = setTimeout(() => setCopied(false), COPIED_MS);
		return () => clearTimeout(timer);
	}, [copied]);

	useEffect(() => {
		if (captioning) captionField.current?.focus();
	}, [captioning]);

	const shown = cn(
		"absolute top-1 z-10 flex opacity-0 transition-opacity group-hover/code:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100",
		open && "opacity-100",
	);

	return (
		<NodeViewWrapper className="featul-code group/code" data-wrap={wrap ? "" : undefined}>
			<div className={cn(shown, "left-1.5")} contentEditable={false}>
				<LanguagePicker
					language={language}
					onChange={(next) => {
						updateAttributes({ language: next });
						const pos = getPos();
						if (typeof pos !== "number") return;
						editor
							.chain()
							.command(({ tr }) => {
								tr.setSelection(TextSelection.near(tr.doc.resolve(pos + 1)));
								return true;
							})
							.focus()
							.run();
					}}
					onOpenChange={(next) => setOpen(next ? "language" : null)}
					open={open === "language"}
				/>
			</div>
			<div
				className={cn(
					shown,
					"right-1.5 rounded-[5px] bg-white p-px shadow-[0_0_0_1px_rgba(15,15,15,0.08)] dark:bg-[#2C2C2C] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.07)]",
				)}
				contentEditable={false}
			>
				<button
					className={buttonClass}
					onClick={() => {
						navigator.clipboard?.writeText(node.textContent).then(
							() => setCopied(true),
							() => {},
						);
					}}
					type="button"
				>
					{copied ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
					{copied ? "Copied" : "Copy"}
				</button>
				<Menu onOpenChange={(next) => setOpen(next ? "more" : null)}>
					<EditorTip label="More">
						<DropdownMenuTrigger asChild>
							<button aria-label="More" className={cn(buttonClass, "px-1.5")} type="button">
								<MoreIcon size={14} />
							</button>
						</DropdownMenuTrigger>
					</EditorTip>
					<MenuContent align="end">
						<MenuItem
							checked={wrap}
							icon={WrapIcon}
							onSelect={() => updateAttributes({ wrap: !wrap, lineNumbers: false })}
						>
							Wrap code
						</MenuItem>
						<MenuItem
							checked={numbered}
							icon={LineNumbersIcon}
							onSelect={() => updateAttributes({ lineNumbers: !numbered, wrap: false })}
						>
							Line numbers
						</MenuItem>
						<MenuItem icon={CaptionIcon} onSelect={() => setCaptioning(true)}>
							Caption
						</MenuItem>
						<MenuSeparator />
						<MenuItem
							danger
							icon={TrashIcon}
							onSelect={() => {
								const pos = getPos();
								if (typeof pos === "number") deleteBlock(editor, pos);
							}}
						>
							Delete
						</MenuItem>
					</MenuContent>
				</Menu>
			</div>
			<pre spellCheck={false}>
				{numbered ? (
					<span aria-hidden="true" className="featul-code-lines" contentEditable={false} style={{ whiteSpace: "pre" }}>
						{lineNumbers(node.textContent)}
					</span>
				) : null}
				<NodeViewContent<"code"> as="code" style={{ whiteSpace: wrap ? "pre-wrap" : "pre" }} />
			</pre>
			{caption || captioning ? (
				<div className="featul-code-caption" contentEditable={false}>
					<input
						aria-label="Caption"
						className="w-full border-0 bg-transparent p-0 text-inherit outline-none placeholder:text-[#A5A29A] dark:placeholder:text-[#6B6B6B]"
						onBlur={() => setCaptioning(false)}
						onChange={(event) => updateAttributes({ caption: event.target.value })}
						onKeyDown={(event) => {
							if (event.key !== "Enter" && event.key !== "Escape") return;
							event.preventDefault();
							event.stopPropagation();
							event.currentTarget.blur();
						}}
						placeholder="Write a caption…"
						ref={captionField}
						value={caption}
					/>
				</div>
			) : null}
		</NodeViewWrapper>
	);
}

function LanguagePicker({
	language,
	onChange,
	open,
	onOpenChange,
}: {
	language: string | null;
	onChange: (language: string) => void;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const [query, setQuery] = useState("");
	const [active, setActive] = useState(0);
	const list = useRef<HTMLDivElement>(null);
	const current = languageId(language);
	const text = query.trim().toLowerCase();
	const found = CODE_LANGUAGES.filter((item) => item.label.toLowerCase().includes(text) || item.id.startsWith(text));

	const move = (index: number) => {
		const next = (index + found.length) % found.length;
		setActive(next);
		list.current?.children[next]?.scrollIntoView({ block: "nearest" });
	};
	const pick = (id: string) => {
		onOpenChange(false);
		onChange(id);
	};
	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Enter") return;
		event.preventDefault();
		if (!found.length) return;
		if (event.key === "Enter") pick(found[active]!.id);
		else move(active + (event.key === "ArrowDown" ? 1 : -1));
	};

	return (
		<Popover
			onOpenChange={(next) => {
				setQuery("");
				setActive(
					Math.max(
						0,
						CODE_LANGUAGES.findIndex((item) => item.id === current),
					),
				);
				onOpenChange(next);
			}}
			open={open}
		>
			<PopoverTrigger asChild>
				<button aria-label={`Language: ${languageLabel(language)}`} className={buttonClass} type="button">
					{languageLabel(language)}
					<CaretDownIcon className="opacity-70" size={9} />
				</button>
			</PopoverTrigger>
			<PopoverContent
				align="start"
				className={cn(menuSurfaceClass, "w-max p-1")}
				onCloseAutoFocus={(event) => event.preventDefault()}
				unstyled
			>
				<div className="p-1 pb-1.5">
					<input
						aria-label="Search for a language"
						className={fieldClass}
						onChange={(event) => {
							setQuery(event.target.value);
							setActive(0);
						}}
						onKeyDown={onKeyDown}
						placeholder="Search for a language…"
						value={query}
					/>
				</div>
				<div aria-label="Languages" className="flex max-h-56 flex-col overflow-y-auto" ref={list} role="listbox">
					{found.map((item, index) => (
						<button
							aria-selected={item.id === current}
							className={cn(menuRowClass, "border-0 bg-transparent text-inherit", index === active && menuRowActiveClass)}
							key={item.id}
							onClick={() => pick(item.id)}
							onMouseMove={() => setActive(index)}
							// Opens with the current language in view.
							ref={(element) => {
								if (element && !text && item.id === current && !list.current?.dataset.placed) {
									element.scrollIntoView({ block: "nearest" });
									if (list.current) list.current.dataset.placed = "";
								}
							}}
							role="option"
							tabIndex={-1}
							type="button"
						>
							<span className="flex-1 pr-4">{item.label}</span>
							{item.id === current ? <CheckIcon className="shrink-0" size={14} /> : null}
						</button>
					))}
				</div>
				{found.length === 0 ? <p className={cn("m-0 px-2 py-1 text-sm", menuMutedClass)}>No languages found</p> : null}
			</PopoverContent>
		</Popover>
	);
}
