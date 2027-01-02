"use client";

import { useCallback, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { client } from "@featul/api/client";
import type { MediaItem } from "@featul/editor";

/** What the editor's image block needs: a way to upload, and the pictures used lately. */
export type EditorImages = {
  upload: (file: File) => Promise<string>;
  fetchMedia: () => Promise<MediaItem[]>;
};

/** Pairs an upload with the workspace's recent pictures, and lists each new upload among them. */
export function useEditorImages(workspaceSlug: string, uploadFile: (file: File) => Promise<string>): EditorImages {
  const queryClient = useQueryClient();

  const fetchMedia = useCallback(
    () =>
      queryClient.fetchQuery<MediaItem[]>({
        queryKey: ["recent-images", workspaceSlug],
        queryFn: async () => {
          const res = await client.storage.recentImages.$get({ slug: workspaceSlug });
          if (!res.ok) throw new Error("Couldn't load recent pictures");
          return (await res.json()).images;
        },
        staleTime: 60_000,
      }),
    [queryClient, workspaceSlug],
  );

  const upload = useCallback(
    async (file: File) => {
      const url = await uploadFile(file);
      queryClient.setQueryData<MediaItem[]>(["recent-images", workspaceSlug], (images) =>
        images ? [{ id: url, url, name: file.name, type: "image" }, ...images] : images,
      );
      return url;
    },
    [queryClient, uploadFile, workspaceSlug],
  );

  return useMemo(() => ({ upload, fetchMedia }), [upload, fetchMedia]);
}
