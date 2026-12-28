"use client";

import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import type { HelpNavSummary } from "@featul/api/help/queries";
import { expectOk, helpSettingsKey } from "./useHelpTree";

/** Help center visibility and counts, shared by the sidebar, list header and settings. */
export function useHelpSettings(slug: string, initialData?: HelpNavSummary) {
  const queryClient = useQueryClient();
  const { data } = useQuery<HelpNavSummary>({
    queryKey: helpSettingsKey(slug),
    queryFn: async () => {
      const res = await client.help.settings.$get({ slug });
      await expectOk(res, "Couldn't load help center settings");
      return (await res.json()) as HelpNavSummary;
    },
    enabled: !!slug,
    initialData,
    staleTime: 60_000,
  });

  const setVisible = useCallback(
    async (next: boolean) => {
      const apply = (isVisible: boolean) =>
        queryClient.setQueryData<HelpNavSummary>(helpSettingsKey(slug), (prev) =>
          prev ? { ...prev, isVisible } : prev,
        );
      apply(next);
      try {
        const res = await client.help.toggleVisibility.$post({ slug, isVisible: next });
        await expectOk(res, "Couldn't update visibility");
        toast.success(next ? "Help center is turned on" : "Help center is turned off");
      } catch (error) {
        apply(!next);
        toast.error(error instanceof Error ? error.message : "Couldn't update visibility");
      }
    },
    [queryClient, slug],
  );

  return { data, isVisible: data?.isVisible ?? true, setVisible };
}
