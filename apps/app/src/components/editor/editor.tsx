"use client";

import {
	EditorBlockControls,
	EditorBubbleMenu,
	EditorClearFormatting,
	EditorContext,
	EditorLinkSelector,
	EditorMarkBold,
	EditorMarkCode,
	EditorMarkHighlight,
	EditorMarkItalic,
	EditorMarkStrike,
	EditorMarkSubscript,
	EditorMarkSuperscript,
	EditorMarkTextColor,
	EditorMarkUnderline,
	EditorNodeBulletList,
	EditorNodeCode,
	EditorContent as TiptapEditorContent,
	EditorStaticContent,
	EditorNodeHeading1,
	EditorNodeHeading2,
	EditorNodeHeading3,
	EditorNodeOrderedList,
	EditorNodeQuote,
	EditorNodeTaskList,
	EditorNodeText,
	EditorSelector,
	EditorTableMenus,
	useCurrentEditor,
	useFeatulEditor as usefeatulEditor,
	type Editor as TiptapEditor,
	type AdditionalSlashSuggestionsSource,
	type JSONContent,
	type MentionSuggestionItem,
} from "@featul/editor";
import { applyEditorEdits } from "./patch";
import { Button } from "@featul/ui/components/button";
import { Sparkles } from "@/components/global/icons";
import {
	forwardRef,
	type ForwardedRef,
	useCallback,
	useImperativeHandle,
	useRef,
} from "react";

const proseClass = "prose prose-neutral dark:prose-invert max-w-none focus:outline-none min-h-[200px] [&_a]:cursor-pointer";

/** The text as the editor will draw it, for the server render and until the editor exists. */
export function FeedEditorStatic({ content, className }: { content?: JSONContent; className?: string }) {
	return (
		<div className={className}>
			<div className={proseClass}>
				<EditorStaticContent content={content ?? null} />
			</div>
		</div>
	);
}

/**
 * Feed Editor Menus and Content
 *
 * This component provides the editor menus (bubble menu, table menus) and content.
 * It relies on the editor instance from context (EditorContext / useFeatulEditor).
 */
function FeedEditorMenus({ onAiSelection }: { onAiSelection?: () => void }) {
	const { editor } = useCurrentEditor();
	const contentEditor: TiptapEditor | null = editor;

	if (!contentEditor) {
		return null;
	}

	return (
		<>
			<EditorBubbleMenu>
				<EditorSelector title="Text">
					<EditorNodeText />
					<EditorNodeHeading1 />
					<EditorNodeHeading2 />
					<EditorNodeHeading3 />
					<EditorNodeBulletList />
					<EditorNodeOrderedList />
					<EditorNodeTaskList />
					<EditorNodeQuote />
					<EditorNodeCode />
				</EditorSelector>

				<EditorSelector title="Format">
					<EditorMarkBold />
					<EditorMarkItalic />
					<EditorMarkUnderline />
					<EditorMarkStrike />
					<EditorMarkCode />
					<EditorMarkSuperscript />
					<EditorMarkSubscript />
				</EditorSelector>

				<EditorMarkTextColor />
				<EditorMarkHighlight />

				<EditorLinkSelector />

				<EditorClearFormatting />

				{onAiSelection ? (
					<Button
						type="button"
						variant="plain"
						size="sm"
						className="h-8.5 gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground"
						onMouseDown={(event) => event.preventDefault()}
						onClick={onAiSelection}
						aria-label="Edit selection with AI"
						title="Edit selection with AI"
					>
						<Sparkles className="size-3.5" />
						Ask AI
					</Button>
				) : null}
			</EditorBubbleMenu>

			<div className={proseClass}>
				<TiptapEditorContent editor={contentEditor} />
			</div>

			<EditorBlockControls />
			<EditorTableMenus />
		</>
	);
}

export type EditorTextSelection = {
	from: number;
	to: number;
	text: string;
};

export interface FeedEditorRef {
	focus: () => void;
	getContent: () => JSONContent | undefined;
	setContent: (content: JSONContent) => void;
	applyMarkdownEdits: (edits: Array<{ before: string; after: string }>) => boolean;
	getMarkdown: () => string | undefined;
	setContentFromMarkdown: (markdown: string) => void;
	setStreamingMarkdown: (markdown: string) => void;
	beginAiStream: () => void;
	updateStreamingMarkdown: (markdown: string) => void;
	getTextSelection: () => EditorTextSelection | null;
	replaceTextRangeWithMarkdown: (
		selection: EditorTextSelection,
		markdown: string,
	) => boolean;
}

export interface FeedEditorProps {
	initialContent?: JSONContent;
	placeholder?: string;
	className?: string;
	onUpdate?: (content: JSONContent) => void;
	editable?: boolean;
	mentionSuggestions?: MentionSuggestionItem[];
	/** Upload handler for images (slash command, drag & drop, paste) */
	onImageUpload?: (file: File) => Promise<string>;
	additionalSlashSuggestions?: AdditionalSlashSuggestionsSource;
	onAiSelection?: () => void;
}

/**
 * FeedEditor
 *
 * Editor wrapper used by the changelog pages.
 * Exposes an imperative ref with `focus` and `getContent`.
 */
export const FeedEditor = forwardRef(
	(
		{
			initialContent,
			placeholder = "Press / for commands",
			className,
			onUpdate,
			editable = true,
			mentionSuggestions,
			onImageUpload,
			additionalSlashSuggestions,
			onAiSelection,
		}: FeedEditorProps,
		ref: ForwardedRef<FeedEditorRef>,
	) => {
		const mentionSuggestionsRef = useRef<MentionSuggestionItem[]>(
			mentionSuggestions ?? [],
		);
		mentionSuggestionsRef.current = mentionSuggestions ?? [];
		const getMentionSuggestions = useCallback(
			() => mentionSuggestionsRef.current,
			[],
		);
		const streamStateRef = useRef({
			lastAppliedLength: 0,
			lastGoodMarkdown: "",
		});

		const editor = usefeatulEditor({
			content: initialContent,
			placeholder,
			editable,
			imageUpload: onImageUpload ? { upload: onImageUpload } : undefined,
			mentionSuggestions: getMentionSuggestions,
			additionalSlashSuggestions,
			onUpdate: ({ editor }) => {
				onUpdate?.(editor.getJSON());
			},
		});

		useImperativeHandle(
			ref,
			() => ({
				focus: () => {
					editor?.chain().focus().run();
				},
				getContent: () => editor?.getJSON(),
				setContent: (content) => {
					editor?.commands.setContent(content);
				},
				applyMarkdownEdits: (edits) =>
					editor ? applyEditorEdits(editor, edits) : false,
				getMarkdown: () => editor?.getMarkdown(),
				setContentFromMarkdown: (markdown: string) => {
					if (!editor) return;
					editor.commands.setContent(markdown, { contentType: "markdown" });
				},
				setStreamingMarkdown: (markdown: string) => {
					if (!editor) return;
					editor.commands.setContent(markdown, {
						contentType: "markdown",
						emitUpdate: true,
					});
				},
				beginAiStream: () => {
					if (!editor) return;
					streamStateRef.current = {
						lastAppliedLength: 0,
						lastGoodMarkdown: "",
					};
					editor.commands.setContent("", { emitUpdate: false });
				},
				updateStreamingMarkdown: (markdown: string) => {
					if (!editor || !markdown.trim()) return;

					const state = streamStateRef.current;
					if (markdown.length <= state.lastAppliedLength) return;

					const grewBy = markdown.length - state.lastAppliedLength;
					const isFirstUpdate = state.lastAppliedLength === 0;
					const onBoundary =
						markdown.endsWith("\n\n") ||
						(markdown.endsWith("\n") && grewBy >= 12);

					if (isFirstUpdate) {
						if (markdown.trim().length < 16) return;
					} else if (!onBoundary && grewBy < 48) {
						return;
					}

					const prevTextLen = editor.state.doc.textContent.length;
					editor.commands.setContent(markdown, {
						contentType: "markdown",
						emitUpdate: false,
					});
					const nextTextLen = editor.state.doc.textContent.length;

					if (nextTextLen === 0 && markdown.trim().length > 0) {
						if (state.lastGoodMarkdown) {
							editor.commands.setContent(state.lastGoodMarkdown, {
								contentType: "markdown",
								emitUpdate: false,
							});
						}
						return;
					}

					if (prevTextLen > 30 && nextTextLen < prevTextLen * 0.5) {
						if (state.lastGoodMarkdown) {
							editor.commands.setContent(state.lastGoodMarkdown, {
								contentType: "markdown",
								emitUpdate: false,
							});
						}
						return;
					}

					state.lastAppliedLength = markdown.length;
					state.lastGoodMarkdown = markdown;
				},
				getTextSelection: () => {
					if (!editor) return null;
					const { from, to, empty } = editor.state.selection;
					if (empty) return null;
					return {
						from,
						to,
						text: editor.state.doc.textBetween(from, to, "\n"),
					};
				},
				replaceTextRangeWithMarkdown: (selection, markdown) => {
					if (!editor) return false;
					if (selection.from < 0 || selection.to > editor.state.doc.content.size) {
						return false;
					}
					const currentText = editor.state.doc.textBetween(
						selection.from,
						selection.to,
						"\n",
					);
					if (currentText !== selection.text) return false;

					if (!markdown) {
						return editor.commands.deleteRange({ from: selection.from, to: selection.to });
					}

					return editor
						.chain()
						.focus()
						.insertContentAt(
							{ from: selection.from, to: selection.to },
							markdown,
							{ contentType: "markdown" },
						)
						.run();
				},
			}),
			[editor],
		);

		if (!editor) {
			return <FeedEditorStatic content={initialContent} className={className} />;
		}

		return (
			<EditorContext.Provider value={{ editor }}>
				<div className={className}>
					<FeedEditorMenus onAiSelection={onAiSelection} />
				</div>
			</EditorContext.Provider>
		);
	},
);

FeedEditor.displayName = "FeedEditor";

export default FeedEditor;
