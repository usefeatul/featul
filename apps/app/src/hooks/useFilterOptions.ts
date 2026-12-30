"use client";

import { useQuery } from "@tanstack/react-query";
import { client } from "@featul/api/client";

export type BoardOption = { id: string; name: string; slug: string };
export type TagOption = { id: string; name: string; slug: string };

/** The boards a request can be filtered by: every board but the roadmap and changelog. */
export function useBoardOptions(slug: string) {
  const { data: boards = [], isLoading } = useQuery({
    queryKey: ["boards", slug],
    enabled: Boolean(slug),
    queryFn: async () => {
      const res = await client.board.byWorkspaceSlug.$get({ slug });
      const data = (await res.json().catch(() => null)) as {
        boards?: Array<Partial<BoardOption>>;
      } | null;
      return (Array.isArray(data?.boards) ? data.boards : [])
        .filter(
          (board): board is BoardOption =>
            typeof board?.id === "string" &&
            typeof board?.name === "string" &&
            typeof board?.slug === "string" &&
            board.slug !== "roadmap" &&
            board.slug !== "changelog",
        )
        .map(({ id, name, slug }) => ({ id, name, slug }));
    },
    staleTime: 300_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  return { boards, isLoading };
}

/** The tags a request can be filtered by. */
export function useTagOptions(slug: string) {
  const { data: tags = [], isLoading } = useQuery({
    queryKey: ["tags", slug],
    enabled: Boolean(slug),
    queryFn: async () => {
      const res = await client.board.tagsByWorkspaceSlug.$get({ slug });
      const data = (await res.json().catch(() => null)) as {
        tags?: Array<Partial<TagOption>>;
      } | null;
      return (Array.isArray(data?.tags) ? data.tags : []).filter(
        (tag): tag is TagOption =>
          typeof tag?.id === "string" && typeof tag?.name === "string" && typeof tag?.slug === "string",
      );
    },
    staleTime: 300_000,
    gcTime: 300_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  return { tags, isLoading };
}
