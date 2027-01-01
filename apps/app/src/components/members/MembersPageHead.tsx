"use client";

import React, { useState } from "react";
import { cn } from "@featul/ui/lib/utils";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import { ArrowUpDownIcon, FilterIcon } from "@/components/global/icons";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import PageMenu from "@/components/global/PageMenu";
import Pricing from "@/components/sidebar/pricing";
import { notion } from "@/components/requests/page/notion";
import { ViewTab, toolButton } from "@/components/requests/RequestsPageHead";
import { useInBrowser } from "@/hooks/useInBrowser";
import { MEMBER_GROUPS, MEMBER_GROUP_LABELS, MEMBER_SORT_LABELS, type MemberSort } from "@/lib/member/view";
import type { Role } from "@/types/team";
import { InviteDialog } from "./InviteDialog";
import { RoleItems } from "./RoleMenu";
import { useSeats } from "./seats";
import { useDirectory, useMemberViewState } from "./use-members";

const TableViewIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" aria-hidden {...props}>
    <path
      fill="currentColor"
      d="M5.5 3h13A2.5 2.5 0 0 1 21 5.5V9H3V5.5A2.5 2.5 0 0 1 5.5 3ZM3 10.5h5.5V21h-3A2.5 2.5 0 0 1 3 18.5ZM10 21V10.5h11v8a2.5 2.5 0 0 1-2.5 2.5Z"
    />
  </svg>
);

const Tick = ({ on }: { on: boolean }) => (on ? <span className="ml-auto text-xs">✓</span> : null);

const pressed = cn("bg-[#37352F]/[0.06] dark:bg-white/[0.08]", notion.text);

function ToolMenu({
  label,
  icon,
  active,
  children,
}: {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  children: (close: () => void) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <ActionTooltip label={label}>
        <PopoverTrigger asChild>
          <button type="button" aria-pressed={active} className={cn(toolButton, "flex cursor-pointer items-center", active && pressed)}>
            {icon}
            <span className="peek-label">{label}</span>
          </button>
        </PopoverTrigger>
      </ActionTooltip>
      <PopoverContent list align="end" className="min-w-0 w-fit">
        {children(() => setOpen(false))}
      </PopoverContent>
    </Popover>
  );
}

/** The split "Invite" button: the left half opens the dialog, the caret picks the role first. */
export function InviteButton({ workspaceSlug, className }: { workspaceSlug: string; className?: string }) {
  const { canManage } = useDirectory(workspaceSlug);
  // The server can't know who is asking here, so it renders the button off.
  const inBrowser = useInBrowser();
  const disabled = !inBrowser || !canManage;
  const [menu, setMenu] = useState(false);
  const [dialog, setDialog] = useState<{ role: Role | null; open: boolean }>({ role: null, open: false });
  // With every free seat taken, both halves open the plans instead of an invite the server would refuse.
  const seatsFull = useSeats(workspaceSlug).full;
  const [plansOpen, setPlansOpen] = useState(false);
  const invite = (role: Role) => (seatsFull ? setPlansOpen(true) : setDialog({ role, open: true }));
  const half =
    "flex h-7 cursor-pointer items-center text-white transition-colors hover:bg-[#0077D4] disabled:cursor-default disabled:hover:bg-transparent";

  return (
    <div
      title={inBrowser && !canManage ? "Only the owner and admins can invite" : undefined}
      className={cn(
        "flex shrink-0 items-stretch overflow-hidden rounded-[7px] bg-[#2383E2] shadow-[inset_0_-1px_0_rgba(0,0,0,0.12)]",
        disabled && "opacity-50",
        className,
      )}
    >
      <button type="button" aria-haspopup="dialog" disabled={disabled} onClick={() => invite("member")} className={cn(half, "px-2.5 text-sm font-medium")}>
        Invite
      </button>
      <span aria-hidden className="w-px bg-white/35" />
      <Popover open={menu} onOpenChange={setMenu}>
        <ActionTooltip label="Invite with a role">
          <PopoverTrigger asChild>
            <button type="button" disabled={disabled} aria-label="Invite with a role" className={cn(half, "px-1.5")}>
              <svg viewBox="0 0 24 24" aria-hidden className="size-3.5">
                <path fill="currentColor" d="M6.5 9h11a.6.6 0 0 1 .45 1l-5.5 6.1a.6.6 0 0 1-.9 0L6.05 10a.6.6 0 0 1 .45-1Z" />
              </svg>
            </button>
          </PopoverTrigger>
        </ActionTooltip>
        <PopoverContent list align="end" className="min-w-0 w-fit">
          <RoleItems
            onPick={(role) => {
              setMenu(false);
              invite(role);
            }}
          />
        </PopoverContent>
      </Popover>
      <InviteDialog
        slug={workspaceSlug}
        role={dialog.role}
        open={dialog.open}
        onOpenChange={(open) => setDialog((current) => ({ ...current, open }))}
      />
      {seatsFull ? (
        <Pricing slug={workspaceSlug} collapsed={false} plan="free" open={plansOpen} onOpenChange={setPlansOpen} />
      ) : null}
    </div>
  );
}

/** The members as a Notion database page: a title, then its view and tools. Desktop only. */
export default function MembersPageHead() {
  const { slug, view, setView } = useMemberViewState();

  return (
    <div className={cn("hidden lg:block", notion.font)}>
      <div className="flex items-center gap-2.5 pt-1 pb-4">
        <h1 className={cn("m-0 truncate text-[28px] leading-10 font-bold tracking-[-0.02em]", notion.text)}>Members</h1>
      </div>
      <div className="flex items-center justify-between gap-4 pb-2.5">
        <nav aria-label="Views" className="flex items-center gap-1">
          <ViewTab active icon={<TableViewIcon className="size-3.5" />} onClick={() => undefined}>
            Table
          </ViewTab>
        </nav>
        <div className="flex items-center gap-1">
          {view.group ? (
            <button type="button" onClick={() => setView({ role: null })} className={cn(toolButton, "flex cursor-pointer items-center")}>
              Clear
            </button>
          ) : null}
          <ToolMenu label="Filter" icon={<FilterIcon aria-hidden className="size-4" size={16} />} active={Boolean(view.group)}>
            {(close) => (
              <PopoverList>
                {MEMBER_GROUPS.map((group) => (
                  <PopoverListItem
                    key={group}
                    role="menuitemradio"
                    aria-checked={view.group === group}
                    onClick={() => {
                      setView({ role: view.group === group ? null : group });
                      close();
                    }}
                  >
                    <span className="text-sm">{MEMBER_GROUP_LABELS[group]}</span>
                    <Tick on={view.group === group} />
                  </PopoverListItem>
                ))}
              </PopoverList>
            )}
          </ToolMenu>
          <ToolMenu label="Sort" icon={<ArrowUpDownIcon aria-hidden className="size-4" />} active={view.sort !== "joined"}>
            {(close) => (
              <PopoverList>
                {(Object.keys(MEMBER_SORT_LABELS) as MemberSort[]).map((sort) => (
                  <PopoverListItem
                    key={sort}
                    role="menuitemradio"
                    aria-checked={view.sort === sort}
                    onClick={() => {
                      setView({ sort: sort === "joined" ? null : sort });
                      close();
                    }}
                  >
                    <span className="text-sm">{MEMBER_SORT_LABELS[sort]}</span>
                    <Tick on={view.sort === sort} />
                  </PopoverListItem>
                ))}
              </PopoverList>
            )}
          </ToolMenu>
          <PageMenu />
          <InviteButton workspaceSlug={slug} className="ml-1.5" />
        </div>
      </div>
    </div>
  );
}
