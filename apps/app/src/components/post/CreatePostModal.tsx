"use client"

import React, { useState, useEffect } from "react"
import { SettingsDialogShell } from "@/components/settings/global/SettingsDialogShell"
import Dictation, { DictationBar } from "@/components/comments/dictation"
import { useSpeechDictation } from "@/hooks/useSpeechDictation"
import { transcribePostAudio } from "@/lib/post/voice"
import { BoardSelector } from "./BoardSelector"
import { StatusSelector } from "./StatusSelector"
import { TagSelector } from "./TagSelector"
import { composerChipClass, PostComposer } from "./PostComposer"
import { AuthorPicker } from "./AuthorPicker"
import { useTeamMembers } from "@/hooks/useTeamMembers"
import VisibilityPicker from "@/components/requests/meta/VisibilityPicker"
import { DomainIcon } from "@/components/global/icons"
import WorkspaceMark from "@/components/global/WorkspaceMark"
import { Button } from "@featul/ui/components/button"
import type { Member } from "@/types/team"
import { usePostSubmission } from "@/hooks/usePostSubmission"
import { usePostUpload } from "@/hooks/usePostUpload"
import { useWorkspaceBoards } from "@/hooks/useWorkspaceBoards"
import { client } from "@featul/api/client"
import { useRouter } from "next/navigation"
import { useSimilarPosts } from "@/hooks/useSimilarPosts"
import { SimilarPosts } from "./SimilarPosts"
import type { TagSummary, PostUser } from "@/types/post"
import { canSubmitPostForm } from "@/hooks/postSubmitGuard"
import { createPostImageTransferHandlers } from "@/lib/post/transfer"
import { useDraft } from "@/hooks/useDraft"

export function CreatePostModal({
  open,
  onOpenChange,
  workspaceSlug,
  user,
  initialStatus = "pending",
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  workspaceSlug: string
  user?: PostUser
  initialStatus?: string
}) {
  const router = useRouter()
  const { boards, selectedBoard, setSelectedBoard } = useWorkspaceBoards({
    open,
    workspaceSlug,
  })

  // New State for Status and Tags
  const [status, setStatus] = useState(initialStatus)
  const [availableTags, setAvailableTags] = useState<TagSummary[]>([])
  const [selectedTags, setSelectedTags] = useState<string[]>([])

  // Who the post is from. Null means the signed-in person.
  const [author, setAuthor] = useState<Member | null>(null)
  const { members, meId, canActForOthers } = useTeamMembers(workspaceSlug, open)
  const [isPrivate, setIsPrivate] = useState(false)

  useEffect(() => {
    if (open) {
      setStatus(initialStatus)
      setAuthor(null)
      setIsPrivate(false)
    }
  }, [open, initialStatus])

  const {
    uploadedImages,
    uploadingImage,
    fileInputRef,
    setUploadedImages,
    handleFileSelect,
    handleImageFiles,
    handleRemoveImage,
    maxFiles,
    ALLOWED_IMAGE_TYPES,
  } = usePostUpload(workspaceSlug, selectedBoard?.slug)

  const clearDraftRef = React.useRef(() => {})

  const {
    title,
    setTitle,
    content,
    setContent,
    isPending,
    submitPost
  } = usePostSubmission({
    workspaceSlug,
    onSuccess: () => {
      clearDraftRef.current()
      onOpenChange(false)
      setUploadedImages([])
      // Reset fields
      setStatus(initialStatus)
      setSelectedTags([])
    },
    onCreated: (post) => {
      router.push(`/workspaces/${workspaceSlug}/requests/${post.slug}`)
    },
    skipDefaultRedirect: true
  })

  const { clearDraft } = useDraft({
    workspaceSlug,
    open,
    title,
    content,
    images: uploadedImages,
    setTitle,
    setContent,
    setImages: setUploadedImages,
  })
  clearDraftRef.current = clearDraft

  useEffect(() => {
    if (!open) return

    let canceled = false

    const fetchTags = async () => {
      const res = await client.board.tagsByWorkspaceSlug.$get({ slug: workspaceSlug })
      if (!res.ok || canceled) return
      const data = (await res.json()) as { tags?: TagSummary[] } | null
      const tags = (Array.isArray(data?.tags) ? data.tags : []).map((t) => ({
        id: t.id,
        name: t.name,
        slug: t.slug,
        color: t.color
      }))
      if (!canceled) {
        setAvailableTags(tags)
      }
    }

    fetchTags()

    return () => {
      canceled = true
    }
  }, [open, workspaceSlug])

  // Voice typing adds to the description, so the title stays the person's own.
  const transcribe = (audio: string) => transcribePostAudio(workspaceSlug, audio)
  const dictation = useSpeechDictation(transcribe, (transcript) => {
    setContent(content.trim() ? `${content.trimEnd()} ${transcript}` : transcript)
  })
  const { cancel: cancelDictation } = dictation

  // The hook outlives the dialog, so closing it has to stop the microphone.
  useEffect(() => {
    if (!open) cancelDictation()
  }, [open, cancelDictation])

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault()
    if (dictation.state !== "idle") return
    // Find tag IDs from selected slugs/ids
    const tagIds = availableTags.filter(t => selectedTags.includes(t.id)).map(t => t.id)
    submitPost(selectedBoard, user ?? null, uploadedImages, status, tagIds, author?.userId, isPrivate)
  }

  const { posts: similarPosts } = useSimilarPosts({
    title,
    boardSlug: selectedBoard?.slug,
    workspaceSlug,
    enabled: open,
    surface: "workspace",
  })

  const toggleTag = (tagId: string) => {
    setSelectedTags(prev =>
      prev.includes(tagId)
        ? prev.filter(id => id !== tagId)
        : [...prev, tagId]
    )
  }

  const canSubmit = canSubmitPostForm({
    title,
    hasSelectedBoard: !!selectedBoard,
    isPending,
    uploadingImage,
  })

  const imageTransfer = createPostImageTransferHandlers({
    onImageFiles: handleImageFiles,
    uploading: uploadingImage,
    imageCount: uploadedImages.length,
    maxImages: maxFiles,
  })

  return (
    <SettingsDialogShell
      open={open}
      onOpenChange={onOpenChange}
      title="Create post"
      width="wide"
      offsetY="10%"
      innerClassName="px-2.5 py-4"
      headerContent={
        <BoardSelector
          boards={boards}
          selectedBoard={selectedBoard}
          onSelectBoard={setSelectedBoard}
          chevron
        />
      }
    >
      <form
        onSubmit={handleSubmit}
        className="flex min-h-0 flex-1 flex-col px-1.5"
        {...imageTransfer}
      >
        <PostComposer
          author={{
            name: author ? author.name || "Unnamed member" : user?.name || "You",
            image: author ? author.image : user?.image,
            note: "Your team",
            wrap: canActForOthers
              ? (identity) => (
                  <AuthorPicker
                    members={members}
                    selectedId={author?.userId ?? meId}
                    meId={meId}
                    onSelect={(member) => setAuthor(member.userId === meId ? null : member)}
                    authorName={author ? author.name || "Unnamed member" : user?.name || "You"}
                  >
                    {identity}
                  </AuthorPicker>
                )
              : undefined,
          }}
          title={title}
          setTitle={setTitle}
          content={content}
          setContent={setContent}
          contentPlaceholder="Describe the request, or drop images here"
          uploadedImages={uploadedImages}
          uploadingImage={uploadingImage}
          handleRemoveImage={handleRemoveImage}
          fileInputRef={fileInputRef}
          handleFileSelect={handleFileSelect}
          ALLOWED_IMAGE_TYPES={ALLOWED_IMAGE_TYPES}
          maxImages={maxFiles}
          isPending={isPending}
          canSubmit={canSubmit && dictation.state === "idle"}
          similar={
            <SimilarPosts
              posts={similarPosts}
              linkPrefix={`/workspaces/${workspaceSlug}/requests`}
              onLinkClick={() => onOpenChange(false)}
            />
          }
          tools={
            <>
              <StatusSelector status={status} onStatusChange={setStatus} className={composerChipClass} />
              <TagSelector
                availableTags={availableTags}
                selectedTags={selectedTags}
                onToggleTag={toggleTag}
                emptyLabel="Add tags"
                className="h-8"
              />
              {canActForOthers ? (
                <VisibilityPicker
                  workspaceSlug={workspaceSlug}
                  isPrivate={isPrivate}
                  onSelect={setIsPrivate}
                  trigger={
                    <Button
                      type="button"
                      variant="plain"
                      size="sm"
                      aria-label={`Visibility: ${isPrivate ? "Team only" : "Everyone"}`}
                      className={`gap-1.5 rounded-lg px-2.5 text-xs font-medium ${composerChipClass}`}
                    >
                      {isPrivate ? <WorkspaceMark slug={workspaceSlug} className="size-3.5" /> : <DomainIcon className="size-3.5" />}
                      {isPrivate ? "Team only" : "Everyone"}
                    </Button>
                  }
                />
              ) : null}
            </>
          }
          voice={<Dictation onStart={dictation.start} disabled={isPending} />}
          recording={
            dictation.state === "idle" ? null : (
              <DictationBar
                state={dictation.state}
                elapsed={dictation.elapsed}
                analyser={dictation.analyser}
                failure={dictation.failure}
                onCancel={dictation.cancel}
                onDone={dictation.stop}
                onRetry={dictation.retry}
              />
            )
          }
        />
      </form>
    </SettingsDialogShell>
  )
}
