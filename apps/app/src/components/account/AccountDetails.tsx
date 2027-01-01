"use client";

import React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getDisplayUser } from "@/utils/user";
import { Input } from "@featul/ui/components/input";
import { toast } from "sonner";
import { authClient } from "@featul/auth/client";
import SettingRow from "@/components/settings/global/row";
import { updateAccountUserInCache } from "./cache";
import { accountQueryKeys } from "./keys";
import { plainFieldClass } from "./plain";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import { useSettingsPlain } from "@/components/settings/global/plain";

type AccountDetailsProps = {
  initialUser?: { name?: string; email?: string; image?: string | null } | null;
};

export default function AccountDetails({ initialUser }: AccountDetailsProps) {
  const queryClient = useQueryClient();
  const plain = useSettingsPlain();
  const [name, setName] = React.useState(() =>
    String(initialUser?.name || "").trim(),
  );
  const [saving, setSaving] = React.useState(false);

  const syncUser = React.useCallback(
    (
      nextUser: { name?: string; email?: string; image?: string | null } | null,
    ) => {
      if (!nextUser) return;
      try {
        updateAccountUserInCache(queryClient, nextUser);
      } catch (e: unknown) {
        console.error(e);
      }
    },
    [queryClient],
  );

  const { data } = useQuery<{
    user: { name?: string; email?: string; image?: string | null } | null;
  }>({
    queryKey: accountQueryKeys.me,
    queryFn: async () => {
      const s = await authClient.getSession();
      const sessionData =
        s && typeof s === "object" && "data" in s ? s.data : s;
      const u =
        sessionData && typeof sessionData === "object" && "user" in sessionData
          ? sessionData.user
          : null;
      return {
        user: u as {
          name?: string;
          email?: string;
          image?: string | null;
        } | null,
      };
    },
    initialData: () => ({ user: initialUser || null }),
    placeholderData: (prev) => prev,
    staleTime: 300_000,
    gcTime: 900_000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    enabled: !initialUser,
  });

  const user = data?.user || null;

  React.useEffect(() => {
    if (user) {
      setName((user?.name || "").trim());
    }
  }, [user]);

  const d = getDisplayUser(user || undefined);

  const onSave = React.useCallback(async () => {
    if (saving) return;
    const nextName = name.trim();
    const previousName = (user?.name || "").trim();

    // Skip if no change
    if (nextName === previousName) return;

    if (!nextName && !previousName) {
      toast.error("Please enter a name");
      return;
    }

    setSaving(true);

    // Optimistic update - instant UI feedback
    const optimisticUser = { ...(user || {}), name: nextName || previousName };
    syncUser(optimisticUser);
    toast.success("Saved");

    try {
      const { error, data: saveData } = await authClient.updateUser({
        name: nextName || undefined,
      });
      if (error) {
        // Revert on error
        if (user) syncUser(user);
        setName(previousName);
        toast.error(error.message || "Failed to save");
        return;
      }
      // Update with server response if available
      const updatedUser =
        saveData && typeof saveData === "object" && "user" in saveData
          ? (saveData.user as {
              name?: string;
              email?: string;
              image?: string | null;
            })
          : optimisticUser;
      syncUser(updatedUser);
    } catch (err: unknown) {
      // Revert on error
      if (user) syncUser(user);
      setName(previousName);
      const msg = err instanceof Error ? err.message : "Failed to save";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }, [saving, name, user, syncUser]);

  const nameField = (className: string) => (
    <Input
      aria-label="Display name"
      variant={plain ? "plain" : undefined}
      value={name}
      onChange={(e) => setName(e.target.value)}
      onBlur={() => {
        if (name.trim() !== (user?.name || "").trim()) void onSave();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
      className={className}
      placeholder="Your name"
    />
  );

  if (plain) {
    // Window: the name is a field you type into; the email is read-only, so plain text.
    return (
      <>
        <SettingRow label="Name" description="What people see on your requests and comments.">
          {nameField(cn(plainFieldClass, "w-auto min-w-24 max-w-full field-sizing-content sm:max-w-72"))}
        </SettingRow>
        <SettingRow label="Email" description="Where sign-in codes and notifications go.">
          <span className={cn("max-w-72 truncate text-sm", notion.label)}>{d.email || "None"}</span>
        </SettingRow>
      </>
    );
  }

  return (
    <>
      <SettingRow
        label="Display name"
        description="The name people see on your posts and comments."
      >
        <Input
          aria-label="Display name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => {
            if (name.trim() !== (user?.name || "").trim()) void onSave();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          className="h-9 w-auto min-w-16 max-w-full field-sizing-content sm:max-w-80 placeholder:text-accent"
          placeholder="Your name"
        />
      </SettingRow>
      <SettingRow
        label="Email address"
        description="The email associated with your account."
      >
        <Input
          aria-label="Email address"
          value={d.email || ""}
          readOnly
          className="h-9 w-auto min-w-16 max-w-full field-sizing-content sm:max-w-80 text-muted-foreground"
        />
      </SettingRow>
    </>
  );
}
