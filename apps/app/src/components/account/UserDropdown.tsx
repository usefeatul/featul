"use client";

import React from "react";
import { useRouter, usePathname } from "next/navigation";
import { cn } from "@featul/ui/lib/utils";
import {
  sidebarLeadSlotClassName,
  sidebarRowClassName,
} from "@/components/sidebar/styles";
import {
  DropdownMenu,
  DropdownMenuTrigger,
} from "@featul/ui/components/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogInner,
  DialogTitle,
} from "@featul/ui/components/dialog";
import {
  Avatar,
  AvatarImage,
  AvatarFallback,
} from "@featul/ui/components/avatar";
import { authClient } from "@featul/auth/client";
import { toast } from "sonner";
import { getSlugFromPath } from "@/config/nav";
import { client } from "@featul/api/client";
import { useQueryClient } from "@tanstack/react-query";
import {
  AccountIcon,
  ChevronDownIcon,
  WorkspaceSwitcherIcon,
} from "@/components/global/icons";
import { SidebarBadge } from "@/components/sidebar/badge";
import SignIn from "@/components/auth/SignIn";
import SignUp from "@/components/auth/SignUp";
import type { AuthMode } from "@/types/auth";
import { useCloseThenOpenAuth } from "@/hooks/useCloseThenOpenAuth";
import AccountActionsPopover, {
  type AccountActionsPopoverHandle,
} from "./AccountActionsPopover";
import UserDropdownMenu from "./UserDropdownMenu";
import UserDropdownQuickSwitch from "./UserDropdownQuickSwitch";
import { useUserDropdownData } from "./useUserDropdownData";
import { useWorkspaceNavigation } from "./useWorkspaceNavigation";
import { accountQueryKeys } from "./keys";
import type { DeviceAccount, UserDropdownAccount, UserIdentity } from "./types";
import { MAX_DEVICE_ACCOUNTS } from "./constants";

export default function UserDropdown({
  className = "",
  initialUser,
  initialDeviceAccounts,
  collapsed = false,
  variant = "row",
}: {
  /** `nav` reads as one more sidebar row and opens upwards. */
  variant?: "row" | "nav";
  className?: string;
  initialUser?: UserIdentity;
  initialDeviceAccounts?: DeviceAccount[];
  collapsed?: boolean;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const pathname = usePathname() || "/";
  const slug = React.useMemo(() => {
    const parts = (pathname || "/").split("/");
    if (parts[1] !== "workspaces") return getSlugFromPath(pathname);
    const maybe = parts[2] || "";
    if (!maybe || maybe === "account/" || maybe === "new") return "";
    return maybe;
  }, [pathname]);

  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [switchingAccountUserId, setSwitchingAccountUserId] = React.useState<
    string | null
  >(null);
  const [removingAccountUserId, setRemovingAccountUserId] = React.useState<
    string | null
  >(null);
  const [authModalOpen, setAuthModalOpen] = React.useState(false);
  const [authMode, setAuthMode] = React.useState<AuthMode>("sign-in");
  const [authRedirectTo, setAuthRedirectTo] = React.useState(pathname);
  const nextAuthRedirectRef = React.useRef<string | null>(null);
  const accountActionsPopoverRef =
    React.useRef<AccountActionsPopoverHandle | null>(null);

  const { displayUser, initials, accounts, showAccounts } = useUserDropdownData(
    {
      initialUser,
      initialDeviceAccounts,
    },
  );
  const { navigateAfterSwitch, navigateToAccountProfile } =
    useWorkspaceNavigation(slug);

  const closeDropdown = React.useCallback(() => {
    setOpen(false);
    accountActionsPopoverRef.current?.close();
  }, []);

  const openAuthModal = React.useCallback(
    (mode: AuthMode) => {
      const currentPath =
        typeof window !== "undefined"
          ? `${window.location.pathname}${window.location.search}`
          : pathname;
      const redirectTo =
        nextAuthRedirectRef.current || currentPath || pathname || "/start";
      nextAuthRedirectRef.current = null;
      setAuthRedirectTo(redirectTo);
      setAuthMode(mode);
      setAuthModalOpen(true);
    },
    [pathname],
  );

  const { closeThenOpenAuth } = useCloseThenOpenAuth({
    closeCurrent: () => setOpen(false),
    openAuth: openAuthModal,
  });

  const onSwitchAccount = React.useCallback(
    async (userId: string) => {
      if (switchingAccountUserId || removingAccountUserId || !userId) return;
      if (
        accounts.some(
          (account) => account.userId === userId && account.isCurrent,
        )
      ) {
        setOpen(false);
        return;
      }

      setSwitchingAccountUserId(userId);
      accountActionsPopoverRef.current?.close();
      const toastId = toast.loading("Switching account...");
      try {
        const response = await client.account.switchDeviceAccount.$post({
          userId,
        });
        if (!response.ok) {
          throw new Error("Failed to switch account");
        }

        await Promise.all([
          queryClient.invalidateQueries({ queryKey: accountQueryKeys.me }),
          queryClient.invalidateQueries({
            queryKey: accountQueryKeys.meSidebar,
          }),
          queryClient.invalidateQueries({
            queryKey: accountQueryKeys.workspaces,
          }),
          queryClient.invalidateQueries({
            queryKey: accountQueryKeys.deviceAccountsSidebar,
          }),
        ]);

        toast.success("Account switched", { id: toastId });
        setOpen(false);
        await navigateAfterSwitch();
      } catch {
        toast.error("Failed to switch account", { id: toastId });
      } finally {
        setSwitchingAccountUserId(null);
      }
    },
    [
      switchingAccountUserId,
      removingAccountUserId,
      accounts,
      navigateAfterSwitch,
      queryClient,
    ],
  );

  const onRemoveAccount = React.useCallback(
    async (account: UserDropdownAccount) => {
      if (switchingAccountUserId || removingAccountUserId) return;
      if (!account?.userId || account.isCurrent) return;

      setRemovingAccountUserId(account.userId);
      const toastId = toast.loading("Removing account...");
      try {
        const response = await client.account.removeDeviceAccount.$post({
          userId: account.userId,
        });

        if (!response.ok) {
          const payload = (await response.json().catch(() => null)) as {
            message?: string;
          } | null;
          throw new Error(payload?.message || "Failed to remove account");
        }

        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: accountQueryKeys.deviceAccountsSidebar,
          }),
          queryClient.invalidateQueries({
            queryKey: accountQueryKeys.meSidebar,
          }),
        ]);

        toast.success("Account removed", { id: toastId });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to remove account";
        toast.error(message, { id: toastId });
      } finally {
        setRemovingAccountUserId(null);
      }
    },
    [switchingAccountUserId, removingAccountUserId, queryClient],
  );

  const onOpenAccountActions = React.useCallback(
    (event: React.MouseEvent<HTMLElement>, account: UserDropdownAccount) => {
      accountActionsPopoverRef.current?.open(event, account);
    },
    [],
  );

  const onAccount = React.useCallback(async () => {
    closeDropdown();
    await navigateToAccountProfile();
  }, [closeDropdown, navigateToAccountProfile]);

  const onSignOut = React.useCallback(async () => {
    if (loading || switchingAccountUserId || removingAccountUserId) return;

    setLoading(true);
    try {
      await authClient.signOut();
      toast.success("Signed out");
      router.replace("/auth/signin");
    } catch {
      toast.error("Failed to sign out");
    } finally {
      setLoading(false);
    }
  }, [router, loading, switchingAccountUserId, removingAccountUserId]);

  React.useEffect(() => {
    if (!authModalOpen) {
      void queryClient.invalidateQueries({
        queryKey: accountQueryKeys.meSidebar,
      });
      void queryClient.invalidateQueries({
        queryKey: accountQueryKeys.deviceAccountsSidebar,
      });
    }
  }, [authModalOpen, queryClient]);

  const onOpenAddAccount = React.useCallback(() => {
    void (async () => {
      if (accounts.length >= MAX_DEVICE_ACCOUNTS) {
        toast.error(`You can connect up to ${MAX_DEVICE_ACCOUNTS} accounts`);
        return;
      }

      try {
        const response = await client.account.bootstrapDeviceSession.$post();
        if (!response.ok) {
          const payload = (await response.json().catch(() => null)) as {
            message?: string;
          } | null;
          throw new Error(
            payload?.message ||
              `You can connect up to ${MAX_DEVICE_ACCOUNTS} accounts`,
          );
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : `You can connect up to ${MAX_DEVICE_ACCOUNTS} accounts`;
        toast.error(message);
        return;
      }
      // Add-account should always land on a workspace accessible to the new
      // active account, not the previous account's current workspace.
      nextAuthRedirectRef.current = "/start";
      closeThenOpenAuth("sign-in");
    })();
  }, [accounts.length, closeThenOpenAuth]);

  const isBusy = Boolean(switchingAccountUserId || removingAccountUserId);

  return (
    <div className={cn("w-full", className)}>
      <div className="flex items-center gap-1">
        <div className="min-w-0 flex-1">
          <DropdownMenu
            open={open}
            onOpenChange={(nextOpen) => {
              setOpen(nextOpen);
              if (!nextOpen) {
                accountActionsPopoverRef.current?.close();
              }
            }}
          >
            <DropdownMenuTrigger
              asChild
              className={cn(
                collapsed ? "w-9" : variant === "nav" ? "w-fit max-w-full" : "w-full",
                "cursor-pointer",
              )}
            >
              {variant === "nav" ? (
                // Drawn like the workspace switcher up top: avatar, name, chevron, no fill until hovered.
                <button
                  suppressHydrationWarning
                  type="button"
                  className={cn(
                    "control-radius flex w-fit min-w-0 max-w-full cursor-pointer items-center gap-2 rounded-[9px]! px-2.5 py-1 text-left transition-colors hover:bg-black/[0.05] focus-visible:outline-2 focus-visible:outline-ring dark:hover:bg-white/[0.06]",
                    collapsed && "mx-auto size-9 justify-center gap-0 p-0",
                  )}
                  aria-label={collapsed ? displayUser.name || "Account" : undefined}
                  title={collapsed ? displayUser.name || "Account" : undefined}
                >
                  <Avatar className={cn("size-[22px] shrink-0 text-[9px]", collapsed && "size-6")}>
                    {displayUser.image ? (
                      <AvatarImage
                        key={displayUser.image}
                        src={displayUser.image}
                        alt={displayUser.name}
                      />
                    ) : null}
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                  {!collapsed ? (
                    <>
                      <span suppressHydrationWarning className="truncate text-sm font-medium text-foreground">
                        {displayUser.name || "Account"}
                      </span>
                      <ChevronDownIcon
                        aria-hidden
                        className="size-3.5 shrink-0 text-foreground"
                      />
                    </>
                  ) : null}
                </button>
              ) : (
              <button
                suppressHydrationWarning
                type="button"
                className={cn(
                  sidebarRowClassName,
                  "text-foreground hover:bg-muted dark:hover:bg-black/40",
                  collapsed &&
                    "mx-auto size-9 w-9 flex-none justify-center gap-0 px-0 py-0",
                )}
                aria-label={collapsed ? displayUser.name || "Account" : undefined}
                title={collapsed ? displayUser.name || "Account" : undefined}
              >
                <span className={sidebarLeadSlotClassName}>
                  <Avatar className="size-5">
                    {displayUser.image ? (
                      <AvatarImage
                        key={displayUser.image}
                        src={displayUser.image}
                        alt={displayUser.name}
                      />
                    ) : null}
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                </span>
                {!collapsed ? (
                  <>
                    <span className="min-w-0 flex-1 truncate text-left transition-colors">
                      {displayUser.name || "Account"}
                    </span>
                    <SidebarBadge className="ml-auto shrink-0">
                      <WorkspaceSwitcherIcon className="size-3 text-neutral-600 dark:text-neutral-300" />
                    </SidebarBadge>
                  </>
                ) : null}
              </button>
              )}
            </DropdownMenuTrigger>

            <UserDropdownMenu
              collapsed={collapsed}
              placement={variant === "nav" ? "above" : undefined}
              showAccounts={showAccounts}
              accounts={accounts}
              switchingAccountUserId={switchingAccountUserId}
              removingAccountUserId={removingAccountUserId}
              loading={loading}
              onAccount={onAccount}
              onSignOut={onSignOut}
              onOpenAddAccount={onOpenAddAccount}
              onSwitchAccount={onSwitchAccount}
              onOpenAccountActions={onOpenAccountActions}
            />
          </DropdownMenu>
        </div>

        {!collapsed && variant === "row" ? (
          <UserDropdownQuickSwitch
            accounts={accounts}
            switchingAccountUserId={switchingAccountUserId}
            removingAccountUserId={removingAccountUserId}
            onSwitchAccount={onSwitchAccount}
            onOpenMenu={() => setOpen(true)}
            onOpenAccountActions={onOpenAccountActions}
          />
        ) : null}
      </div>

      <AccountActionsPopover
        ref={accountActionsPopoverRef}
        accounts={accounts}
        isBusy={isBusy}
        removingAccountUserId={removingAccountUserId}
        onSwitchAccount={onSwitchAccount}
        onRemoveAccount={onRemoveAccount}
      />

      <Dialog open={authModalOpen} onOpenChange={setAuthModalOpen}>
        <DialogContent fluid className="w-[min(90vw,400px)]">
          <DialogHeader className="flex flex-row items-center justify-between space-y-0 pb-0">
            <DialogTitle className="flex items-center gap-2 px-2 mt-0.5 py-0.5 text-sm font-normal">
              <AccountIcon className="size-3.5 text-primary" />
              {authMode === "sign-in" ? "Add account" : "Create account"}
            </DialogTitle>
          </DialogHeader>
          <DialogInner className="max-h-[66vh] overflow-y-auto pt-5 pb-4">
            {authMode === "sign-in" ? (
              <SignIn
                redirectTo={authRedirectTo}
                embedded
                onSwitchMode={() => setAuthMode("sign-up")}
              />
            ) : (
              <SignUp
                redirectTo={authRedirectTo}
                embedded
                onSwitchMode={() => setAuthMode("sign-in")}
              />
            )}
          </DialogInner>
        </DialogContent>
      </Dialog>
    </div>
  );
}
