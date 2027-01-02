import type { ChainedCommands } from "@tiptap/core";
import type { SuggestionOptions } from "@tiptap/suggestion";
import {
	BulletListIcon,
	CalloutIcon,
	CodeIcon,
	Heading1Icon,
	Heading2Icon,
	Heading3Icon,
	ImageIcon,
	NumberedListIcon,
	QuoteIcon,
	TableIcon,
	TextIcon,
	TodoIcon,
	XIcon,
	YouTubeIcon,
} from "../../components/ui/glyphs";
import type { SuggestionItem } from "../../types";

/** Runs on the line the command was typed on, with the "/…" already gone. */
const block =
	(run: (chain: ChainedCommands) => ChainedCommands): SuggestionItem["command"] =>
	({ editor, range }) => {
		run(editor.chain().focus().deleteRange(range)).run();
	};

const BASIC = "Basic blocks";
const MEDIA = "Media";

const ITEMS: SuggestionItem[] = [
	{
		group: BASIC,
		title: "Text",
		description: "Just start writing with plain text.",
		searchTerms: ["p", "paragraph"],
		icon: TextIcon,
		command: block((chain) => chain.setNode("paragraph")),
	},
	{
		group: BASIC,
		title: "Heading 1",
		description: "Big section heading.",
		shortcut: "#",
		searchTerms: ["title", "big", "large", "h1"],
		icon: Heading1Icon,
		command: block((chain) => chain.setNode("heading", { level: 1 })),
	},
	{
		group: BASIC,
		title: "Heading 2",
		description: "Medium section heading.",
		shortcut: "##",
		searchTerms: ["subtitle", "medium", "h2"],
		icon: Heading2Icon,
		command: block((chain) => chain.setNode("heading", { level: 2 })),
	},
	{
		group: BASIC,
		title: "Heading 3",
		description: "Small section heading.",
		shortcut: "###",
		searchTerms: ["subtitle", "small", "h3"],
		icon: Heading3Icon,
		command: block((chain) => chain.setNode("heading", { level: 3 })),
	},
	{
		group: BASIC,
		title: "To-do list",
		description: "Track tasks with a to-do list.",
		shortcut: "[]",
		searchTerms: ["todo", "task", "list", "check", "checkbox"],
		icon: TodoIcon,
		command: block((chain) => chain.toggleTaskList()),
	},
	{
		group: BASIC,
		title: "Bulleted list",
		description: "Create a simple bulleted list.",
		shortcut: "-",
		searchTerms: ["unordered", "point", "bullet"],
		icon: BulletListIcon,
		command: block((chain) => chain.toggleBulletList()),
	},
	{
		group: BASIC,
		title: "Numbered list",
		description: "Create a list with numbering.",
		shortcut: "1.",
		searchTerms: ["ordered"],
		icon: NumberedListIcon,
		command: block((chain) => chain.toggleOrderedList()),
	},
	{
		group: BASIC,
		title: "Callout",
		description: "Make writing stand out.",
		shortcut: ">",
		searchTerms: ["note", "info", "tip", "warning", "highlight"],
		icon: CalloutIcon,
		command: block((chain) => chain.wrapIn("blockquote")),
	},
	{
		group: BASIC,
		title: "Quote",
		description: "Capture a quote.",
		searchTerms: ["blockquote"],
		icon: QuoteIcon,
		command: block((chain) => chain.wrapIn("blockquote", { variant: "quote" })),
	},
	{
		group: BASIC,
		title: "Code",
		description: "Capture a code snippet.",
		shortcut: "```",
		searchTerms: ["codeblock"],
		icon: CodeIcon,
		command: block((chain) => chain.toggleCodeBlock()),
	},
	{
		group: BASIC,
		title: "Table",
		description: "Add rows and columns.",
		searchTerms: ["table", "grid"],
		icon: TableIcon,
		command: block((chain) => chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true })),
	},
	{
		group: MEDIA,
		title: "Image",
		description: "Upload or embed with a link.",
		searchTerms: ["image", "picture", "photo", "img"],
		icon: ImageIcon,
		command: block((chain) => chain.insertContent({ type: "imageUpload" })),
	},
	{
		group: MEDIA,
		title: "YouTube",
		description: "Embed a YouTube video.",
		searchTerms: ["youtube", "video", "embed"],
		icon: YouTubeIcon,
		command: block((chain) => chain.insertContent({ type: "youtubeUpload" })),
	},
	{
		group: MEDIA,
		title: "X post",
		description: "Embed a post from X.",
		searchTerms: ["twitter", "tweet", "x"],
		icon: XIcon,
		command: block((chain) => chain.insertContent({ type: "twitterUpload" })),
	},
];

/** The blocks listed when typing "/" in the editor. */
export const defaultSlashSuggestions: SuggestionOptions<SuggestionItem>["items"] = () => ITEMS;
