"use client";

import React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getDisplayUser } from "@/utils/user";
import { toast } from "sonner";
import { authClient } from "@featul/auth/client";
import { MailIcon, IdCardIcon } from "@/components/global/icons";
import { PropertyRow, propertyInputClass, propertyTextClass } from "@/components/settings/global/properties";
import { updateAccountUserInCache } from "./cache";
import { accountQueryKeys } from "./keys";
import { cn } from "@featul/ui/lib/utils";

type AccountDetailsProps = {
  initialUser?: { name?: string; email?: string; image?: string | null } | null;
  /** Sits between Name and Email, as Logo follows Name in Branding. */
  photo?: React.ReactNode;
};

/** Profile → Name, then the photo, then Email: the name saves when you leave the field; the email is read-only. */
export default function AccountDetails({ initialUser, photo }: AccountDetailsProps) {
  const queryClient = useQueryClient();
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
    toast.success("Name saved");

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

  return (
    <>
      <PropertyRow icon={IdCardIcon} label="Name">
        <input
          aria-label="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => {
            if (name.trim() !== (user?.name || "").trim()) void onSave();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          placeholder="Your name"
          className={propertyInputClass}
        />
      </PropertyRow>
      {photo}
      <PropertyRow icon={MailIcon} label="Email">
        <span className={cn("truncate", propertyTextClass)}>{d.email || "None"}</span>
      </PropertyRow>
    </>
  );
}
