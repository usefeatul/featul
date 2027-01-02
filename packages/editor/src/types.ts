/** biome-ignore-all lint/suspicious/noExplicitAny: <expanation> */
import type { Editor, Extension, Range } from "@tiptap/core";
import type { LucideIcon } from "lucide-react";
import type { ComponentType, SVGProps } from "react";

/**
 * Icon type that accepts Lucide icons, custom SVG components, or render functions
 */
export type EditorIcon =
    | LucideIcon
    | ComponentType<SVGProps<SVGSVGElement>>
    | ComponentType<Record<string, unknown>>
    | ((props: Record<string, unknown>) => React.ReactNode);

/**
 * Suggestion item for slash command menu
 */
export type SuggestionItem = {
    title: string;
    description: string;
    icon: EditorIcon;
    searchTerms: string[];
    /** Heading it is listed under. */
    group?: string;
    /** What to type for it instead, e.g. "#". */
    shortcut?: string;
    command: (props: { editor: Editor; range: Range }) => void;
};

/**
 * Props for editor button components
 */
export type EditorButtonProps = {
    name: string;
    isActive: () => boolean;
    command: () => void;
    icon: EditorIcon;
    hideName?: boolean;
};

/**
 * Props for slash command menu component
 */
export type EditorSlashMenuProps = {
    items: SuggestionItem[];
    command: (item: SuggestionItem) => void;
    editor: Editor;
    range: Range;
    /** Where the typed "/" is. */
    clientRect?: (() => DOMRect | null) | null;
    onDismiss?: () => void;
    /** The first list has arrived. */
    ready?: boolean;
};

/**
 * Slash node attributes type
 */
export type SlashNodeAttrs = {
    id: string | null;
    label?: string | null;
};

/**
 * Media item type for image upload extension
 */
export type MediaItem = {
    id: string;
    url: string;
    name: string;
    type: "image" | "video" | "file";
};

/**
 * Image upload extension options
 */
export type ImageUploadOptions = {
    /** Upload handler function - required for upload functionality */
    upload?: (file: File) => Promise<string>;
    /** File accept types (default: 'image/*') */
    accept?: string;
    /** Max file size in bytes */
    maxSize?: number;
    /** Max number of files */
    limit?: number;
    /** Error handler */
    onError?: (error: Error) => void;
    /** Media library items */
    media?: MediaItem[];
    /** Function to fetch media */
    fetchMedia?: () => Promise<MediaItem[]>;
};

/**
 * Mention suggestion item used by @mention autocomplete
 */
export type MentionSuggestionItem = {
    id: string;
    label: string;
    email?: string | null;
    avatarUrl?: string | null;
};

/**
 * Mention source used by the editor.
 * Can be a static list or a callback for dynamic/async-safe reads.
 */
export type MentionSuggestionSource =
    | MentionSuggestionItem[]
    | (() => MentionSuggestionItem[]);

export type AdditionalSlashSuggestionsSource =
    | SuggestionItem[]
    | ((props: { editor: Editor; query: string }) => SuggestionItem[] | Promise<SuggestionItem[]>);
