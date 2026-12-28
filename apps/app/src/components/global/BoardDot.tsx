"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { client } from "@featul/api/client";
import { cn } from "@featul/ui/lib/utils";

// Far enough apart to tell boards from each other, and readable on light and dark.
const COLORS = [
  "#5b93e6", // blue
  "#f08a3c", // orange
  "#3fb57a", // green
  "#9b7bea", // purple
  "#e86ba4", // pink
  "#d9a514", // amber
  "#2fb3c0", // teal
  "#e5615c", // red
  "#8fbf3a", // lime
  "#6f74e8", // indigo
];

export const boardColorsKey = ["board-colors"] as const;

/** A board's colour dot. Boards take colours in the order they were created. */
export default function BoardDot({ boardSlug, className }: { boardSlug?: string | null; className?: string }) {
  const params = useParams<{ subdomain?: string; slug?: string }>();
  // Portal routes use `slug` for the board or page, so the workspace is `subdomain` there.
  const workspaceSlug = params?.subdomain ?? params?.slug ?? "";
  const { data } = useQuery({
    queryKey: [...boardColorsKey, workspaceSlug],
    queryFn: async () => {
      const res = await client.board.colorsByWorkspaceSlug.$get({ slug: workspaceSlug });
      const json = (await res.json().catch(() => null)) as { colors?: Record<string, number> } | null;
      return json?.colors ?? {};
    },
    enabled: Boolean(workspaceSlug),
    staleTime: 60_000,
  });
  const position = boardSlug ? data?.[boardSlug] : undefined;

  return (
    <span
      aria-hidden
      // Grey until the colour is known, so a dot never flashes from one colour to another.
      className={cn("size-1.5 shrink-0 rounded-[50%] bg-muted-foreground/40", className)}
      style={position === undefined ? undefined : { backgroundColor: COLORS[position % COLORS.length] }}
    />
  );
}
