"use client";

import React from "react";
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@featul/ui/components/dropdown-menu";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@featul/ui/components/avatar";
import {
  AccountIcon,
  LogoutIcon,
  PlusIcon,
  TickIcon,
  LoaderIcon,
} from "@/components/global/icons";

import { getInitials } from "@/utils/user";
import { cn } from "@featul/ui/lib/utils";
import type { UserDropdownAccount } from "./types";
import { MAX_DEVICE_ACCOUNTS } from "./constants";

const SIDEBAR_HOVER_ITEM_CLASS =
  "hover:bg-muted dark:hover:bg-black/40 focus:bg-muted dark:focus:bg-black/40 data-[highlighted]:bg-muted dark:data-[highlighted]:bg-black/40";

type UserDropdownMenuProps = {
  collapsed?: boolean;
  /** Open upwards from a row at the foot of the sidebar. */
  placement?: "above";
  showAccounts: boolean;
  accounts: UserDropdownAccount[];
  switchingAccountUserId: string | null;
  removingAccountUserId: string | null;
  loading: boolean;
  onAccount: () => void;
  onSignOut: () => void;
  onOpenAddAccount: () => void;
  onSwitchAccount: (userId: string) => void;
  onOpenAccountActions: (
    event: React.MouseEvent<HTMLElement>,
    account: UserDropdownAccount,
  ) => void;
};

export default function UserDropdownMenu({
  collapsed = false,
  placement,
  showAccounts,
  accounts,
  switchingAccountUserId,
  removingAccountUserId,
  loading,
  onAccount,
  onSignOut,
  onOpenAddAccount,
  onSwitchAccount,
  onOpenAccountActions,
}: UserDropdownMenuProps) {
  const isBusy = Boolean(switchingAccountUserId || removingAccountUserId);
  const isAtAccountLimit = accounts.length >= MAX_DEVICE_ACCOUNTS;
  const isAddAccountDisabled = isBusy || isAtAccountLimit;

  return (
    <DropdownMenuContent
      className="w-max min-w-0 max-w-[85vw]"
      side={collapsed ? "right" : placement === "above" ? "top" : "bottom"}
      align={collapsed ? "end" : placement === "above" ? "start" : "center"}
      sideOffset={collapsed ? 12 : 8}
      withBackdrop
    >
      <DropdownMenuItem
        onSelect={onAccount}
        className={cn(
          "h-9 rounded-lg px-2.5 flex items-center gap-2 group",
          SIDEBAR_HOVER_ITEM_CLASS,
        )}
      >
        <AccountIcon className="size-4 text-foreground transition-colors group-hover:opacity-100 group-hover:text-primary " />
        <span className="transition-colors group-hover:text-foreground">
          Account
        </span>
      </DropdownMenuItem>
      {showAccounts ? (
        <>
          <DropdownMenuSeparator />
          <div className="mx-0.5 my-1 rounded-lg bg-muted/25 p-1">
            <div className="max-h-44 space-y-0.5 overflow-y-auto">
              {accounts.length === 0 ? (
                <div className="px-2 py-2 text-xs text-accent">
                  No connected accounts yet.
                </div>
              ) : null}
              {accounts.map((account) => {
                const initials = getInitials(account.name || "A");
                const disabled = account.isCurrent || isBusy;
                return (
                  <DropdownMenuItem
                    key={account.userId}
                    onSelect={(event) => {
                      event.preventDefault();
                      void onSwitchAccount(account.userId);
                    }}
                    disabled={disabled}
                    className={cn(
                      "h-8 rounded-lg px-2.5 flex items-center gap-2 group",
                      SIDEBAR_HOVER_ITEM_CLASS,
                    )}
                  >
                    <Avatar
                      className="size-4"
                      onContextMenu={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        if (isBusy) return;
                        onOpenAccountActions(event, account);
                      }}
                      title={
                        account.isCurrent
                          ? account.name
                          : `${account.name} (right-click for actions)`
                      }
                    >
                      {account.image ? (
                        <AvatarImage
                          key={account.image}
                          src={account.image}
                          alt={account.name}
                        />
                      ) : null}
                      <AvatarFallback>{initials}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1 truncate transition-colors group-hover:text-foreground">
                      {account.name}
                    </div>
                    {switchingAccountUserId === account.userId ||
                    removingAccountUserId === account.userId ? (
                      <LoaderIcon className="size-4 text-accent" />
                    ) : account.isCurrent ? (
                      <TickIcon
                        className="size-4 shrink-0 text-emerald-500"
                        aria-label="Current account"
                      />
                    ) : null}
                  </DropdownMenuItem>
                );
              })}
            </div>
            <DropdownMenuItem
              onSelect={(event) => {
                event.preventDefault();
                if (isAddAccountDisabled) return;
                onOpenAddAccount();
              }}
              disabled={isAddAccountDisabled}
              className={cn(
                "mt-1 h-8 rounded-lg px-2.5 flex items-center gap-2 whitespace-nowrap group",
                SIDEBAR_HOVER_ITEM_CLASS,
              )}
            >
              <PlusIcon className="size-4 text-foreground transition-colors group-hover:text-primary" />
              <span className="transition-colors group-hover:text-foreground">
                Add account
              </span>
            </DropdownMenuItem>
          </div>
        </>
      ) : null}
      <DropdownMenuSeparator />
      <DropdownMenuItem
        onSelect={onSignOut}
        className={cn(
          "h-9 rounded-lg px-2.5 flex items-center gap-2 group",
          SIDEBAR_HOVER_ITEM_CLASS,
        )}
        aria-disabled={loading || isBusy}
      >
        <LogoutIcon className="size-4 text-foreground group-hover:opacity-100 group-hover:text-red-500 transition-colors" />
        <span className="transition-colors group-hover:text-foreground">
          Sign out
        </span>
      </DropdownMenuItem>
    </DropdownMenuContent>
  );
}
