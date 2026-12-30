"use client";

import React, { useEffect, useState, useRef } from "react";
import Emoji from "./emoji";
import Visibility from "./visibility";
import Dictation, { DictationBar } from "./dictation";
import MentionList from "./MentionList";
import { MentionTextarea } from "./MentionTextarea";
import { Button } from "@featul/ui/components/button";
import {
  LoaderIcon,
  ImageIcon,
  CornerDownLeft,
  XMarkIcon,
} from "@/components/global/icons";

import { commentActionIconClass } from "./styles";

import { ActionTooltip } from "@/components/global/ActionTooltip";
import ContentImage from "@/components/global/ContentImage";

import { useImageUpload } from "../../hooks/useImageUpload";
import { useMentions } from "../../hooks/useMentions";
import { useCommentSubmit } from "../../hooks/useCommentSubmit";
import { useSpeechDictation } from "../../hooks/useSpeechDictation";
import { transcribeCommentAudio } from "@/lib/comment/service";
import type { CommentSurface } from "@/lib/comment/shared";

interface CommentFormProps {
  postId: string;
  parentId?: string;
  onSuccess?: () => void;
  onBusyChange?: (busy: boolean) => void;
  placeholder?: string;
  autoFocus?: boolean;
  buttonText?: string;
  workspaceSlug?: string;
  surface?: CommentSurface;
  defaultInternal?: boolean;
  compact?: boolean;
}

export default function CommentForm({
  postId,
  parentId,
  onSuccess,
  onBusyChange,
  placeholder = "Write a comment...",
  autoFocus = false,
  buttonText = "Comment",
  workspaceSlug,
  surface = "workspace",
  defaultInternal = false,
  compact = false,
}: CommentFormProps) {
  const [content, setContent] = useState("");
  const [isInternal, setIsInternal] = useState(defaultInternal);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const canMarkInternal = surface === "workspace" && Boolean(workspaceSlug);
  const internalForced = Boolean(parentId && defaultInternal);

  const {
    uploadedImage,
    uploadingImage,
    fileInputRef,
    setUploadedImage,
    handleFileSelect,
    handleRemoveImage,
    ALLOWED_IMAGE_TYPES,
  } = useImageUpload(postId);

  const {
    mentionOpen,
    mentionIndex,
    filteredCandidates,
    checkForMention,
    handleKeyDown,
    insertMention,
    members,
  } = useMentions(workspaceSlug, content, setContent, textareaRef);
  const mentionNames = React.useMemo(
    () => members.map((member) => member.name).filter(Boolean),
    [members],
  );

  const transcribe = (audio: string) => transcribeCommentAudio(postId, audio);
  const dictation = useSpeechDictation(transcribe, (transcript) => {
    const textarea = textareaRef.current;
    setContent((prev) => {
      const caret = Math.min(
        textarea?.selectionEnd ?? prev.length,
        prev.length,
      );
      const before = prev.slice(0, caret);
      const after = prev.slice(caret);
      const lead = before && !/\s$/.test(before) ? " " : "";
      const trail = after && !/^\s/.test(after) ? " " : "";
      const next = before + lead + transcript + trail + after;
      const nextCaret = (before + lead + transcript).length;
      requestAnimationFrame(() => {
        textarea?.focus();
        textarea?.setSelectionRange(nextCaret, nextCaret);
      });
      return next;
    });
  });

  // Voice typing is a team tool; the public portal doesn't offer it.
  const canDictate = surface === "workspace";

  const resetForm = () => {
    setContent("");
    setUploadedImage(null);
    setIsInternal(defaultInternal);
  };

  const { isPending, handleSubmit } = useCommentSubmit({
    postId,
    parentId,
    surface,
    onSuccess,
    resetForm,
  });

  const isBusy = isPending || uploadingImage;
  const canSubmit = Boolean(content.trim() || uploadedImage) && !isBusy;
  const submitLabel =
    internalForced || isInternal ? "Add internal note" : buttonText;
  useEffect(() => {
    onBusyChange?.(isBusy);
    return () => onBusyChange?.(false);
  }, [isBusy, onBusyChange]);

  return (
    <form
      onSubmit={(e) => {
        dictation.cancel();
        handleSubmit(e, content, uploadedImage, internalForced || isInternal);
      }}
      data-dictation={dictation.state}
      className="space-y-2.5"
    >
      <div className="relative">
        <MentionTextarea
          ref={textareaRef}
          value={content}
          mentionNames={mentionNames}
          onChange={(e) => {
            const next = e.target.value;
            setContent(next);
            const caret = e.target.selectionStart || next.length;
            checkForMention(next, caret);
          }}
          placeholder={
            dictation.state === "starting" || dictation.state === "recording"
              ? "Listening…"
              : dictation.state === "transcribing"
                ? "Transcribing…"
                : placeholder
          }
          compact={compact}
          autoFocus={autoFocus}
          disabled={isPending || uploadingImage}
          onKeyDown={handleKeyDown}
        />

        {mentionOpen &&
          filteredCandidates.length > 0 &&
          textareaRef.current && (
            <MentionList
              candidates={filteredCandidates.map((u) => ({
                id: u.userId,
                name: u.name,
                email: u.email,
                image: u.image,
              }))}
              selectedIndex={mentionIndex}
              onSelect={(user) => insertMention(user.name)}
              className="left-2 top-full mt-1"
            />
          )}
      </div>

      {/* Image Preview */}
      {uploadedImage && (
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
              disabled={isPending || uploadingImage}
              aria-label="Remove image"
            >
              <XMarkIcon className="size-2.5" />
            </button>
          </ActionTooltip>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept={ALLOWED_IMAGE_TYPES.join(",")}
        onChange={handleFileSelect}
        className="hidden"
        disabled={isPending || uploadingImage}
      />
      {dictation.state === "idle" ? (
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ActionTooltip label="Add image" side="top">
              <Button
                type="button"
                size="icon-sm"
                variant="plain"
                className={commentActionIconClass}
                onClick={() => fileInputRef.current?.click()}
                disabled={isPending || uploadingImage || !!uploadedImage}
                aria-label="Add image"
              >
                {uploadingImage ? (
                  <LoaderIcon className="h-4 w-4" />
                ) : (
                  <ImageIcon className="size-4" />
                )}
              </Button>
            </ActionTooltip>

            <Emoji
              value={content}
              onChange={setContent}
              textareaRef={textareaRef}
              disabled={isBusy}
            />
            {canMarkInternal && (
              <Visibility
                workspaceSlug={workspaceSlug!}
                internal={isInternal}
                onChange={setIsInternal}
                disabled={isBusy}
                forced={internalForced}
              />
            )}
          </div>

          <div className="flex items-center gap-2">
            {canDictate && (
              <Dictation
                onStart={() => void dictation.start()}
                disabled={isBusy}
              />
            )}
            <ActionTooltip label={submitLabel} side="top">
              <Button
                type="submit"
                size="icon-sm"
                variant="default"
                disabled={!canSubmit}
                aria-label={submitLabel}
                aria-busy={isPending}
              >
                {isPending ? (
                  <LoaderIcon className="size-3.5" />
                ) : (
                  <CornerDownLeft className="size-4" strokeWidth={2.25} />
                )}
              </Button>
            </ActionTooltip>
          </div>
        </div>
      ) : (
        <DictationBar
          state={dictation.state}
          elapsed={dictation.elapsed}
          analyser={dictation.analyser}
          failure={dictation.failure}
          onCancel={dictation.cancel}
          onDone={dictation.stop}
          onRetry={dictation.retry}
        />
      )}
    </form>
  );
}
