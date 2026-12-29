"use client";

import { useCallback, useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import { listPostImages } from "@/lib/post/images";
import { usePostUpload, type UploadedImage } from "@/hooks/usePostUpload";

const urls = (images: UploadedImage[]) => images.map((image) => image.url).join("\n");

/**
 * The request's image gallery, editable from the page: "/image" uploads into it and each
 * image can be removed. Every change saves straight away.
 */
export function usePageImages({
  postId,
  workspaceSlug,
  boardSlug,
  image,
  metadata,
}: {
  postId: string;
  workspaceSlug: string;
  boardSlug: string;
  image: string | null;
  metadata: unknown;
}) {
  const queryClient = useQueryClient();
  const upload = usePostUpload(workspaceSlug, boardSlug);
  const { uploadedImages, setUploadedImages } = upload;
  const saved = useRef<UploadedImage[] | null>(null);
  const initial = useRef<UploadedImage[] | null>(null);

  // Start from the stored gallery.
  useEffect(() => {
    initial.current = listPostImages(image, metadata);
    setUploadedImages(initial.current);
    // Only on first load: later changes are ours.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save whenever the gallery changes: an upload finished or an image was removed.
  useEffect(() => {
    if (!saved.current) {
      // Wait until the stored gallery is in state; that one isn't a change.
      if (uploadedImages === initial.current) saved.current = uploadedImages;
      return;
    }
    const previous = saved.current;
    if (urls(previous) === urls(uploadedImages)) return;
    saved.current = uploadedImages;
    const next = uploadedImages;
    void (async () => {
      try {
        const res = await client.post.update.$post({
          postId,
          image: next[0]?.url ?? null,
          images: next.map((item) => ({ url: item.url, name: item.name, type: item.type })),
        });
        if (!res.ok) throw new Error("Could not save images");
        void queryClient.invalidateQueries({ queryKey: ["post-activity", postId] });
        void queryClient.invalidateQueries({ queryKey: ["request-peek"] });
      } catch {
        saved.current = previous;
        setUploadedImages(previous);
        toast.error("Couldn't update the images. Please try again.");
      }
    })();
  }, [postId, queryClient, setUploadedImages, uploadedImages]);

  const pick = useCallback(() => upload.fileInputRef.current?.click(), [upload.fileInputRef]);
  const remove = useCallback(
    (index: number) => setUploadedImages(uploadedImages.filter((_, itemIndex) => itemIndex !== index)),
    [setUploadedImages, uploadedImages],
  );

  return {
    images: uploadedImages,
    uploading: upload.uploadingImage,
    full: uploadedImages.length >= upload.maxFiles,
    pick,
    remove,
    inputProps: {
      ref: upload.fileInputRef,
      type: "file" as const,
      accept: upload.ALLOWED_IMAGE_TYPES.join(","),
      multiple: true,
      hidden: true,
      onChange: upload.handleFileSelect,
    },
  };
}
