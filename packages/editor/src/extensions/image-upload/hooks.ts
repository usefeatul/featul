import { toast } from "sonner";
import type { DragEvent } from "react";
import { useCallback, useState } from "react";

export const useUploader = ({
  onUpload,
  upload,
  onError,
}: {
  onUpload: (url: string) => void;
  upload: (file: File) => Promise<string>;
  onError?: (error: Error) => void;
}) => {
  const [loading, setLoading] = useState(false);

  const uploadImage = useCallback(
    async (file: File) => {
      setLoading(true);
      try {
        const url = await upload(file);
        if (url) {
          onUpload(url);
        } else {
          const error = new Error(
            "Upload failed: Invalid response from server."
          );
          if (onError) {
            onError(error);
          } else {
            toast.error(error.message);
          }
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Failed to upload image";
        const uploadError = new Error(errorMessage);
        if (onError) {
          onError(uploadError);
        } else {
          toast.error(errorMessage);
        }
      }
      setLoading(false);
    },
    [onUpload, upload, onError]
  );

  return { loading, uploadImage };
};

export const useDropZone = ({
  uploader,
}: {
  uploader: (file: File) => void;
}) => {
  const [draggedInside, setDraggedInside] = useState<boolean>(false);

  const onDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      setDraggedInside(false);
      if (!e.dataTransfer.types.includes("Files")) return;
      e.preventDefault();
      e.stopPropagation();

      const fileList = e.dataTransfer.files;
      const files: File[] = [];

      for (let i = 0; i < fileList.length; i += 1) {
        const item = fileList.item(i);
        if (item) {
          files.push(item);
        }
      }

      // Validate only image files
      if (files.some((file) => !file.type.startsWith("image/"))) {
        toast.error("Only image files are allowed");
        return;
      }

      const filteredFiles = files.filter((f) => f.type.startsWith("image/"));
      const file = filteredFiles.length > 0 ? filteredFiles[0] : undefined;

      if (file) {
        uploader(file);
      }
    },
    [uploader]
  );

  const onDragEnter = useCallback((e: DragEvent<HTMLDivElement>) => {
    // Moving a block of the page over this one is not an upload.
    if (e.dataTransfer.types.includes("Files")) setDraggedInside(true);
  }, []);

  const onDragLeave = useCallback((e: DragEvent<HTMLDivElement>) => {
    // Moving onto a child of the block is still inside it.
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    // Some browsers don't say where the pointer went, so look at where it is.
    const box = e.currentTarget.getBoundingClientRect();
    const inside =
      e.clientX > box.left && e.clientX < box.right && e.clientY > box.top && e.clientY < box.bottom;
    if (!e.relatedTarget && inside) return;
    setDraggedInside(false);
  }, []);

  const onDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    e.stopPropagation();
  }, []);

  return { draggedInside, onDragEnter, onDragLeave, onDrop, onDragOver };
};
