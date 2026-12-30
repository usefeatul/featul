"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import type { JSONContent } from "@featul/editor";
import type { FeedEditorRef } from "@/components/editor/editor";
import { IMAGE_UPLOAD_CONTENT_TYPES, CHANGELOG_IMAGE_UPLOAD_MAX_BYTES } from "@featul/api/upload/policy";
import { uploadFileToSignedUrl } from "@/lib/upload";
import { expectOk, useRefreshHelpTree } from "./useHelpTree";

export type HelpArticleFormData = {
  title: string;
  summary: string | null;
  content: JSONContent;
  collectionId: string | null;
  status: "draft" | "published";
};

type Props = {
  workspaceSlug: string;
  mode: "create" | "edit";
  articleId?: string;
  initialData?: HelpArticleFormData;
  /** Prefills a new article's title, e.g. from a content-gap search. */
  initialTitle?: string;
  initialCollectionId?: string | null;
};

/** Uploads a picture for an article's text and returns its address. */
export function useHelpImageUpload(workspaceSlug: string) {
  return useCallback(
    async (file: File): Promise<string> => {
      if (!IMAGE_UPLOAD_CONTENT_TYPES.includes(file.type as (typeof IMAGE_UPLOAD_CONTENT_TYPES)[number])) {
        throw new Error("Unsupported file type");
      }
      if (file.size > CHANGELOG_IMAGE_UPLOAD_MAX_BYTES) {
        throw new Error("Image too large. Maximum size is 5MB.");
      }
      const res = await client.storage.getUploadUrl.$post({
        slug: workspaceSlug,
        fileName: file.name,
        contentType: file.type,
        fileSize: file.size,
        folder: "help/content",
      });
      const data = await res.json();
      if ("uploadUrl" in data && "publicUrl" in data) {
        await uploadFileToSignedUrl(data.uploadUrl, file);
        return data.publicUrl;
      }
      throw new Error("Failed to upload image");
    },
    [workspaceSlug],
  );
}

/** Help article form state, image upload, save, and 5s dirty autosave once the article exists. */
export function useHelpArticle({
  workspaceSlug,
  mode,
  articleId,
  initialData,
  initialTitle,
  initialCollectionId,
}: Props) {
  const router = useRouter();
  const refreshTree = useRefreshHelpTree(workspaceSlug);
  const editorRef = useRef<FeedEditorRef>(null);
  const [title, setTitle] = useState(initialData?.title ?? initialTitle ?? "");
  const [summary, setSummary] = useState(initialData?.summary ?? "");
  const [collectionId, setCollectionId] = useState<string | null>(
    initialData?.collectionId ?? initialCollectionId ?? null,
  );
  const [isDraft, setIsDraft] = useState(initialData?.status !== "published");
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setDirtyState] = useState(false);
  // A failed autosave would otherwise retry (and toast) every 5s; wait for the next edit instead.
  const [autosavePaused, setAutosavePaused] = useState(false);
  const setIsDirty = useCallback((dirty: boolean) => {
    setDirtyState(dirty);
    if (dirty) setAutosavePaused(false);
  }, []);

  const handleImageUpload = useHelpImageUpload(workspaceSlug);

  const handleSave = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      const content = editorRef.current?.getContent();
      if (!title.trim()) {
        if (!silent) toast.error("Please enter a title");
        return;
      }
      if (!content || !content.content?.length) {
        if (!silent) toast.error("Please add some content");
        return;
      }
      setIsSaving(true);
      const status = isDraft ? "draft" : "published";
      try {
        if (mode === "create" || !articleId) {
          const res = await client.help.articlesCreate.$post({
            slug: workspaceSlug,
            title: title.trim(),
            summary: summary.trim() || undefined,
            content: content as { type: string; content?: unknown[] },
            collectionId,
            status,
          });
          await expectOk(res, "Failed to create article");
          const data = await res.json();
          if (!("ok" in data) || !data.ok) throw new Error("Failed to create article");
          setIsDirty(false);
          void refreshTree();
          toast.success(isDraft ? "Draft saved" : "Article published");
          router.replace(`/workspaces/${workspaceSlug}/help/${data.article.id}/edit`);
        } else {
          const res = await client.help.articlesUpdate.$post({
            slug: workspaceSlug,
            articleId,
            title: title.trim(),
            summary: summary.trim() || null,
            content: content as { type: string; content?: unknown[] },
            collectionId,
            status,
          });
          await expectOk(res, "Failed to save article");
          const data = await res.json();
          if (!("ok" in data) || !data.ok) throw new Error("Failed to save article");
          setIsDirty(false);
          void refreshTree();
          if (!silent) toast.success("Changes saved");
        }
      } catch (error) {
        if (silent) setAutosavePaused(true);
        toast.error(error instanceof Error ? error.message : "Something went wrong");
      } finally {
        setIsSaving(false);
      }
    },
    [mode, articleId, workspaceSlug, title, summary, collectionId, isDraft, router, refreshTree, setIsDirty],
  );

  // New articles wait for an explicit save so a half-typed title never creates a row.
  useEffect(() => {
    if (mode !== "edit" || !isDirty || isSaving || autosavePaused) return;
    const timer = setTimeout(() => void handleSave({ silent: true }), 5000);
    return () => clearTimeout(timer);
  }, [mode, isDirty, isSaving, autosavePaused, handleSave]);

  return {
    editorRef,
    title,
    setTitle,
    summary,
    setSummary,
    collectionId,
    setCollectionId,
    isDraft,
    setIsDraft,
    isSaving,
    isDirty,
    setIsDirty,
    handleImageUpload,
    handleSave,
  };
}
