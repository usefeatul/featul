"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  EditorBubbleMenu,
  EditorContent,
  EditorContext,
  EditorLinkSelector,
  EditorMarkBold,
  EditorMarkCode,
  EditorMarkItalic,
  EditorMarkStrike,
  useCommentEditor,
  type Editor,
  type MentionSuggestionItem,
} from "@featul/editor";
import { useSession } from "@featul/auth/client";
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar";
import { cn } from "@featul/ui/lib/utils";
import { LoaderIcon, XMarkIcon } from "@/components/global/icons";
import ContentImage from "@/components/global/ContentImage";
import { ShortcutKey } from "@/components/global/keys";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { getInitials } from "@/utils/user";
import { DictationBar } from "./dictation";
import { formatCommands, mentionCommand, slashIcons, useCommentSlash, type SlashCommand } from "./slash";
import { emptyBlockState, readBlockState, sameBlockState, SendRow, type BlockState } from "./send-row";
import { useImageUpload } from "../../hooks/useImageUpload";
import { useMentionableMembers } from "../../hooks/useMentions";
import { useCommentSubmit } from "../../hooks/useCommentSubmit";
import { useSpeechDictation } from "../../hooks/useSpeechDictation";
import { transcribeCommentAudio } from "@/lib/comment/service";

/** Members as editor @mention suggestions, read lazily so late-loading members still show. */
export function useMentionSuggestions(workspaceSlug: string | undefined) {
  const { members } = useMentionableMembers(workspaceSlug);
  const items = useMemo<MentionSuggestionItem[]>(
    () =>
      members.flatMap((member) => {
        const label = (member.name || "").trim();
        if (!label) return [];
        return [{
          id: member.userId || member.id || label,
          label,
          email: member.email ?? null,
          avatarUrl: member.image ?? null,
        }];
      }),
    [members],
  );
  const ref = useRef(items);
  useEffect(() => {
    ref.current = items;
  }, [items]);
  return useMemo(() => () => ref.current, []);
}

/** Selection menu for inline marks; blocks come from the "/" menu. */
export function CommentBubbleMenu() {
  return (
    <EditorBubbleMenu variant="plain">
      <EditorMarkBold hideName />
      <EditorMarkItalic hideName />
      <EditorMarkStrike hideName />
      <EditorMarkCode hideName />
      <EditorLinkSelector />
    </EditorBubbleMenu>
  );
}

export const richCommentEditorClass =
  "comment-rich max-h-[320px] min-h-6 overflow-y-auto py-[1.5px] text-[#37352F] dark:text-[#D4D4D4]";

function readMarkdown(editor: Editor | null) {
  if (!editor || editor.isEmpty) return "";
  return editor.getMarkdown().trim();
}

function SendArrow() {
  return (
    <svg viewBox="0 0 24 24" width={12} height={12} aria-hidden>
      <path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface RichCommentFormProps {
  postId: string;
  parentId?: string;
  onSuccess?: () => void;
  onBusyChange?: (busy: boolean) => void;
  placeholder?: string;
  autoFocus?: boolean;
  buttonText?: string;
  workspaceSlug?: string;
  defaultInternal?: boolean;
}

/**
 * The team's comment box, Notion style: one plain line beside your avatar, no box.
 * "/" opens lists, quote, code, mentions, images, internal notes and voice typing.
 * Saved as markdown. The public portal keeps the plain `CommentForm`.
 */
export default function RichCommentForm({
  postId,
  parentId,
  onSuccess,
  onBusyChange,
  placeholder = "Add a comment, type / for commands…",
  autoFocus = false,
  buttonText = "Comment",
  workspaceSlug,
  defaultInternal = false,
}: RichCommentFormProps) {
  const { data: session } = useSession();
  const [isInternal, setIsInternal] = useState(defaultInternal);
  const [hasText, setHasText] = useState(false);
  const [blocks, setBlocks] = useState<BlockState>(emptyBlockState);
  const internalForced = Boolean(parentId && defaultInternal);
  const internal = internalForced || isInternal;
  const mentionSuggestions = useMentionSuggestions(workspaceSlug);
  const submitRef = useRef<() => void>(() => {});
  const startDictationRef = useRef<() => void>(() => {});

  const {
    uploadedImage,
    uploadingImage,
    fileInputRef,
    setUploadedImage,
    handleFileSelect,
    handleRemoveImage,
    ALLOWED_IMAGE_TYPES,
  } = useImageUpload(postId);

  const commands = useMemo<SlashCommand[]>(
    () => [
      ...formatCommands,
      ...(workspaceSlug ? [mentionCommand] : []),
      {
        id: "image",
        group: "Insert",
        label: "Image",
        keywords: "picture photo screenshot upload",
        icon: slashIcons.image,
        run: () => fileInputRef.current?.click(),
      },
      ...(internalForced
        ? []
        : [
            isInternal
              ? {
                  id: "public",
                  group: "Insert" as const,
                  label: "Make public",
                  keywords: "visible everyone internal",
                  icon: slashIcons.globe,
                  run: () => setIsInternal(false),
                }
              : {
                  id: "internal",
                  group: "Insert" as const,
                  label: "Internal note",
                  keywords: "private team hidden",
                  icon: slashIcons.lock,
                  run: () => setIsInternal(true),
                },
          ]),
      {
        id: "voice",
        group: "Insert",
        label: "Voice typing",
        keywords: "dictate speak microphone audio",
        icon: slashIcons.mic,
        run: () => startDictationRef.current(),
      },
    ],
    [fileInputRef, internalForced, isInternal, workspaceSlug],
  );
  const slash = useCommentSlash(commands);
  const syncBlocks = (current: Editor) => {
    const next = readBlockState(current);
    setBlocks((previous) => (sameBlockState(previous, next) ? previous : next));
  };

  const editor = useCommentEditor({
    placeholder,
    mentionSuggestions,
    autofocus: autoFocus ? "end" : false,
    editorProps: {
      attributes: {
        class: richCommentEditorClass,
        "aria-label": parentId ? "Reply" : "Comment",
      },
    },
    onUpdate: ({ editor }) => {
      setHasText(!editor.isEmpty);
      syncBlocks(editor);
    },
    onSelectionUpdate: ({ editor }) => syncBlocks(editor),
    onSubmit: () => submitRef.current(),
    slash: slash.bridge,
  });
  useEffect(() => {
    slash.editorRef.current = editor;
  }, [editor, slash.editorRef]);

  const resetForm = () => {
    editor?.commands.clearContent(true);
    setHasText(false);
    setBlocks(emptyBlockState);
    setUploadedImage(null);
    setIsInternal(defaultInternal);
  };

  const { isPending, handleSubmit } = useCommentSubmit({
    postId,
    parentId,
    surface: "workspace",
    onSuccess,
    resetForm,
  });

  const transcribe = (audio: string) => transcribeCommentAudio(postId, audio);
  const dictation = useSpeechDictation(transcribe, (transcript) => {
    editor?.chain().focus().insertContent(` ${transcript} `).run();
  });
  useEffect(() => {
    startDictationRef.current = () => void dictation.start();
  });

  const isBusy = isPending || uploadingImage;
  const canSubmit = Boolean(hasText || uploadedImage) && !isBusy;
  const submitLabel = internal ? "Add internal note" : buttonText;

  useEffect(() => {
    editor?.setEditable(!isPending);
  }, [editor, isPending]);

  useEffect(() => {
    onBusyChange?.(isBusy);
    return () => onBusyChange?.(false);
  }, [isBusy, onBusyChange]);

  const submit = (event?: React.FormEvent) => {
    const formEvent = event ?? ({ preventDefault() {} } as React.FormEvent);
    if (!canSubmit) {
      formEvent.preventDefault();
      return;
    }
    dictation.cancel();
    handleSubmit(formEvent, readMarkdown(editor), uploadedImage, internal, "markdown");
  };
  useEffect(() => {
    submitRef.current = () => submit();
  });

  const name = session?.user?.name ?? "";
  const image = session?.user?.image ?? null;
  const listening = dictation.state !== "idle";
  const sendButton = (
    <ActionTooltip label={<span className="flex items-center gap-2">{submitLabel}<ShortcutKey>Enter</ShortcutKey></span>} side="top">
      <button
        type="submit"
        disabled={!canSubmit}
        aria-label={submitLabel}
        aria-busy={isPending}
        className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#2383E2] text-white transition-colors hover:bg-[#0077D4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
      >
        {isPending ? <LoaderIcon className="size-3" /> : <SendArrow />}
      </button>
    </ActionTooltip>
  );

  return (
    <form onSubmit={submit} data-dictation={dictation.state} className="flex flex-col gap-1.5">
      <div className="flex items-start gap-2.5">
        <Avatar className="size-6 shrink-0">
          {image ? <AvatarImage src={image} alt="" /> : null}
          <AvatarFallback className="bg-[#E8D9C4] text-[11px] font-semibold text-[#7A5A2E]">
            {getInitials(name || "You")}
          </AvatarFallback>
        </Avatar>
        <EditorContext.Provider value={{ editor }}>
          <div className={cn("min-w-0 flex-1 cursor-text", listening && "pointer-events-none opacity-60")}>
            <EditorContent editor={editor} />
            {editor ? <CommentBubbleMenu /> : null}
          </div>
        </EditorContext.Provider>
        {!blocks.hasBlocks && (canSubmit || isPending) ? sendButton : null}
      </div>
      {blocks.hasBlocks && editor ? (
        <SendRow editor={editor} blocks={blocks}>
          {sendButton}
        </SendRow>
      ) : null}
      {slash.menu}

      {internal || uploadedImage || listening ? (
        <div className="ml-[34px] flex flex-col items-start gap-2">
          {internal ? (
            <span className="inline-flex h-5 items-center gap-1.5 text-xs leading-4 text-[#787774] dark:text-[#9B9B9B]">
              {slashIcons.lock}
              Internal note · only your team sees it
              {internalForced ? null : (
                <ActionTooltip label="Make public">
                  <button
                    type="button"
                    onClick={() => setIsInternal(false)}
                    aria-label="Make public"
                    className="flex size-4 cursor-pointer items-center justify-center rounded-[3px] hover:bg-[#37352F]/[0.08] dark:hover:bg-white/[0.08]"
                  >
                    <XMarkIcon className="size-2.5" />
                  </button>
                </ActionTooltip>
              )}
            </span>
          ) : null}
          {uploadedImage ? (
            <div className="relative inline-block">
              <ContentImage
                url={uploadedImage.previewUrl || uploadedImage.url}
                alt={uploadedImage.name}
                className="h-16 w-24"
              />
              <ActionTooltip label="Remove image">
                <button
                  type="button"
                  onClick={() => handleRemoveImage()}
                  className="absolute -top-1.5 -right-1.5 z-20 flex size-4 cursor-pointer items-center justify-center rounded-lg bg-destructive text-destructive-foreground shadow-md ring-1 ring-background hover:bg-destructive/90"
                  disabled={isBusy}
                  aria-label="Remove image"
                >
                  <XMarkIcon className="size-2.5" />
                </button>
              </ActionTooltip>
            </div>
          ) : null}
          {dictation.state !== "idle" ? (
            <div className="w-full">
              <DictationBar
                state={dictation.state}
                elapsed={dictation.elapsed}
                analyser={dictation.analyser}
                failure={dictation.failure}
                onCancel={dictation.cancel}
                onDone={dictation.stop}
                onRetry={dictation.retry}
              />
            </div>
          ) : null}
        </div>
      ) : null}

      <input
        ref={fileInputRef}
        type="file"
        accept={ALLOWED_IMAGE_TYPES.join(",")}
        onChange={handleFileSelect}
        className="hidden"
        disabled={isBusy}
      />
    </form>
  );
}
