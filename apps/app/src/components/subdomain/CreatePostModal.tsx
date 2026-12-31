"use client"

import React from "react"
import { SettingsDialogShell } from "@/components/settings/global/SettingsDialogShell"
import { BoardSelector } from "../post/BoardSelector"
import { PostComposer } from "../post/PostComposer"
import { useCreatePostData } from "../../hooks/useCreatePostData"
import { usePostSubmission } from "../../hooks/usePostSubmission"
import { usePostUpload } from "../../hooks/usePostUpload"
import { useSimilarPosts } from "@/hooks/useSimilarPosts"
import { SimilarPosts } from "../post/SimilarPosts"
import { canSubmitPostForm } from "@/hooks/postSubmitGuard"
import SubdomainAuthModal from "./SubdomainAuthModal"
import { useSubdomainAuthModal } from "@/hooks/useSubdomainAuthModal"
import { useCloseThenOpenAuth } from "@/hooks/useCloseThenOpenAuth"
import { createPostImageTransferHandlers } from "@/lib/post/transfer"
import { useDraft } from "@/hooks/useDraft"
import { CreatePostPage, usePhone } from "./CreatePostPage"

interface CreatePostModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  workspaceSlug: string
  boardSlug: string
  /** A title to start with, such as a search that found nothing. */
  initialTitle?: string
}

export default function CreatePostModal({
  open,
  onOpenChange,
  workspaceSlug,
  boardSlug,
  initialTitle,
}: CreatePostModalProps) {
  const {
    isOpen: isAuthOpen,
    mode: authMode,
    redirectTo: authRedirect,
    setOpen: setAuthOpen,
    setMode: setAuthMode,
    openAuth,
  } = useSubdomainAuthModal()

  const { closeThenOpenAuth } = useCloseThenOpenAuth({
    closeCurrent: () => onOpenChange(false),
    openAuth,
  })

  const { user, boards, selectedBoard, setSelectedBoard } = useCreatePostData({
    open,
    workspaceSlug,
    boardSlug
  })

  const {
    uploadedImages,
    uploadingImage,
    fileInputRef,
    setUploadedImages,
    handleFileSelect,
    handleImageFiles,
    handleImageUpload,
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
    },
    onAuthRequired: () => closeThenOpenAuth("sign-in"),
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

  // Runs after the draft is restored, so the title they asked for wins over an old one.
  React.useEffect(() => {
    if (open && initialTitle) setTitle(initialTitle)
  }, [open, initialTitle, setTitle])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await submitPost(selectedBoard, user, uploadedImages)
  }

  const { posts: similarPosts } = useSimilarPosts({
    title,
    boardSlug: selectedBoard?.slug,
    workspaceSlug,
    enabled: open,
  })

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

  const phone = usePhone()

  return (
    <>
      {phone ? (
        <CreatePostPage
          open={open}
          onOpenChange={onOpenChange}
          user={user}
          boards={boards}
          selectedBoard={selectedBoard}
          onSelectBoard={setSelectedBoard}
          similar={similarPosts}
          title={title}
          setTitle={setTitle}
          content={content}
          setContent={setContent}
          uploadedImages={uploadedImages}
          uploadingImage={uploadingImage}
          handleRemoveImage={handleRemoveImage}
          fileInputRef={fileInputRef}
          uploadImage={handleImageUpload}
          ALLOWED_IMAGE_TYPES={ALLOWED_IMAGE_TYPES}
          maxImages={maxFiles}
          isPending={isPending}
          canSubmit={canSubmit}
          onSubmit={handleSubmit}
          formProps={imageTransfer}
        />
      ) : (
      <SettingsDialogShell
        open={open}
        onOpenChange={onOpenChange}
        title="Create post"
        width="wide"
        offsetY="10%"
        innerClassName="p-4"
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
          className="flex min-h-0 flex-1 flex-col"
          {...imageTransfer}
        >
          <PostComposer
            author={{
              name: user?.name || "Guest",
              image: user?.image,
              note: user ? "Posting publicly" : "Not signed in",
            }}
            title={title}
            setTitle={setTitle}
            content={content}
            setContent={setContent}
            contentPlaceholder="What would you like to see? Drop images here"
            uploadedImages={uploadedImages}
            uploadingImage={uploadingImage}
            handleRemoveImage={handleRemoveImage}
            fileInputRef={fileInputRef}
            handleFileSelect={handleFileSelect}
            ALLOWED_IMAGE_TYPES={ALLOWED_IMAGE_TYPES}
            maxImages={maxFiles}
            isPending={isPending}
            canSubmit={canSubmit}
            similar={<SimilarPosts posts={similarPosts} onLinkClick={() => onOpenChange(false)} />}
          />
        </form>
      </SettingsDialogShell>
      )}

      <SubdomainAuthModal
        open={isAuthOpen}
        onOpenChange={setAuthOpen}
        mode={authMode}
        onModeChange={setAuthMode}
        redirectTo={authRedirect}
      />
    </>
  )
}
