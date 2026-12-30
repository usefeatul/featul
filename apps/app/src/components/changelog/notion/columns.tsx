"use client";

import type { ComponentType, ReactNode, SVGProps } from "react";
import { cn } from "@featul/ui/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar";
import { PopoverList, PopoverListItem } from "@featul/ui/components/popover";
import type { WorkspaceTag } from "@/app/workspaces/[slug]/changelog/data";
import { TagDot } from "@/components/global/tag";
import { HeaderMenu } from "@/components/requests/ColumnFilters";
import {
  CalendarPropIcon,
  DocPropIcon,
  LinkPropIcon,
  PersonPropIcon,
  StatusPropIcon,
  TagsPropIcon,
} from "@/components/requests/page/icons";
import { notion, notionChip, type NotionColor } from "@/components/requests/page/notion";
import { RowLead, TableCheckbox, gridLine, tableInset } from "@/components/requests/table";
import { useTeamMembers } from "@/hooks/useTeamMembers";
import { CHANGELOG_GROUPS, CHANGELOG_GROUP_LABELS, type ChangelogGroup } from "@/lib/changelog/view";
import { useFilterPopover } from "@/lib/filter/store";
import { getInitials } from "@/utils/user";
import { useChangelogViewState } from "./view-state";

export const ENTRY_COLUMNS = {
  entry: "min-w-0 flex-1",
  status: "peek-fold hidden w-[124px] shrink-0 md:flex",
  tags: "peek-fold hidden w-[200px] shrink-0 xl:flex",
  linked: "peek-fold hidden w-[96px] shrink-0 justify-end sm:flex",
  author: "peek-fold hidden w-[150px] shrink-0 lg:flex",
  date: "flex w-[104px] shrink-0 sm:w-[130px]",
} as const;

type EntryColumn = keyof typeof ENTRY_COLUMNS;

/** One status, one colour, on the group pill and the row's chip alike. */
export const GROUP_COLOR: Record<ChangelogGroup, NotionColor> = {
  scheduled: "blue",
  draft: "gray",
  published: "green",
};

export function EntryCell({
  column,
  last = false,
  className,
  children,
}: {
  column: EntryColumn;
  last?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-1.5 self-stretch px-2",
        ENTRY_COLUMNS[column],
        !last && cn("border-r", gridLine),
        className,
      )}
    >
      {children}
    </div>
  );
}

type IconType = ComponentType<SVGProps<SVGSVGElement> & { className?: string }>;

function Check({ on }: { on: boolean }) {
  return on ? <span className="ml-auto text-xs">✓</span> : null;
}

function StatusFilter({ popoverKey }: { popoverKey: string }) {
  const { view, setView } = useChangelogViewState();
  return (
    <HeaderMenu
      label="Status"
      Icon={StatusPropIcon}
      popoverKey={popoverKey}
      picked={view.status ? CHANGELOG_GROUP_LABELS[view.status] : undefined}
    >
      {(close) => (
        <PopoverList>
          {CHANGELOG_GROUPS.map((group) => (
            <PopoverListItem
              key={group}
              role="menuitemradio"
              aria-checked={view.status === group}
              onClick={() => {
                setView({ status: view.status === group ? undefined : group });
                close();
              }}
            >
              <span aria-hidden className={cn("size-2 shrink-0 rounded-full", notionChip[GROUP_COLOR[group]].dot)} />
              <span className="text-sm">{CHANGELOG_GROUP_LABELS[group]}</span>
              <Check on={view.status === group} />
            </PopoverListItem>
          ))}
        </PopoverList>
      )}
    </HeaderMenu>
  );
}

function TagFilter({ popoverKey, tags }: { popoverKey: string; tags: WorkspaceTag[] }) {
  const { view, setView } = useChangelogViewState();
  return (
    <HeaderMenu
      label="Tags"
      Icon={TagsPropIcon}
      popoverKey={popoverKey}
      picked={view.tag ? (tags.find((tag) => tag.id === view.tag)?.name ?? "Tag") : undefined}
    >
      {(close) =>
        tags.length === 0 ? (
          <div className="p-3 text-sm text-accent">No tags</div>
        ) : (
          <PopoverList>
            {tags.map((tag) => (
              <PopoverListItem
                key={tag.id}
                role="menuitemradio"
                aria-checked={view.tag === tag.id}
                onClick={() => {
                  setView({ tag: view.tag === tag.id ? undefined : tag.id });
                  close();
                }}
              >
                <TagDot />
                <span className="truncate text-sm">{tag.name}</span>
                <Check on={view.tag === tag.id} />
              </PopoverListItem>
            ))}
          </PopoverList>
        )
      }
    </HeaderMenu>
  );
}

function AuthorFilter({ popoverKey }: { popoverKey: string }) {
  const { slug, view, setView } = useChangelogViewState();
  const [open] = useFilterPopover(popoverKey);
  // Names are only needed for the open menu, or to say who is picked.
  const { members } = useTeamMembers(slug, open || Boolean(view.author));
  const picked = view.author
    ? members.find((member) => member.userId === view.author)?.name || "Member"
    : undefined;
  return (
    <HeaderMenu label="Author" Icon={PersonPropIcon} popoverKey={popoverKey} picked={picked}>
      {(close) => (
        <PopoverList>
          {members.map((member) => {
            const name = member.name || member.email || "Member";
            return (
              <PopoverListItem
                key={member.userId}
                role="menuitemradio"
                aria-checked={view.author === member.userId}
                onClick={() => {
                  setView({ author: view.author === member.userId ? undefined : member.userId });
                  close();
                }}
              >
                <Avatar className="size-4 rounded-[5px] bg-muted bg-none shadow-none after:hidden dark:shadow-none">
                  {member.image ? <AvatarImage src={member.image} alt="" className="rounded-[inherit]" /> : null}
                  <AvatarFallback className="rounded-[inherit] text-[8px] font-semibold">
                    {getInitials(name)}
                  </AvatarFallback>
                </Avatar>
                <span className="truncate text-sm">{name}</span>
                <Check on={view.author === member.userId} />
              </PopoverListItem>
            );
          })}
        </PopoverList>
      )}
    </HeaderMenu>
  );
}

const HEADINGS: { column: EntryColumn; label: string; Icon: IconType }[] = [
  { column: "entry", label: "Entry", Icon: DocPropIcon },
  { column: "status", label: "Status", Icon: StatusPropIcon },
  { column: "tags", label: "Tags", Icon: TagsPropIcon },
  { column: "linked", label: "Linked", Icon: LinkPropIcon },
  { column: "author", label: "Author", Icon: PersonPropIcon },
  { column: "date", label: "Date", Icon: CalendarPropIcon },
];

/** The row of column names. Status, Tags and Author turn into filter menus once Filter is on. */
export function EntryTableHeader({
  tags,
  isSelecting,
  allSelected,
  onToggleAll,
}: {
  tags: WorkspaceTag[];
  isSelecting: boolean;
  allSelected: boolean;
  onToggleAll: () => void;
}) {
  const { mode, view } = useChangelogViewState();
  const showStatus = mode || Boolean(view.status);
  const showTags = mode || Boolean(view.tag);
  const showAuthor = mode || Boolean(view.author);

  return (
    <li
      className={cn(
        "group/head group/row sticky top-0 z-20 flex h-[34px] list-none bg-background text-[13px]",
        tableInset,
        notion.font,
        notion.label,
      )}
    >
      <div className="flex min-w-0 flex-1 rounded-[7px] bg-[#37352F]/[0.035] dark:bg-white/[0.035]">
        {HEADINGS.map(({ column, label, Icon }) => {
          const menu =
            column === "status" && showStatus ? (
              <StatusFilter popoverKey="changelog-status" />
            ) : column === "tags" && showTags ? (
              <TagFilter popoverKey="changelog-tags" tags={tags} />
            ) : column === "author" && showAuthor ? (
              <AuthorFilter popoverKey="changelog-author" />
            ) : null;
          return (
            <EntryCell key={column} column={column} last className={cn(column === "linked" && "justify-end")}>
              {menu ?? (
                <>
                  {column === "entry" ? (
                    <RowLead
                      selecting={isSelecting}
                      icon={<Icon className={cn("size-3.5 shrink-0", notion.icon)} />}
                      checkbox={
                        <TableCheckbox
                          checked={allSelected}
                          label={allSelected ? "Clear selection" : "Select all loaded entries"}
                          onCheckedChange={onToggleAll}
                          className={cn(!isSelecting && "opacity-0 group-hover/head:opacity-100 focus-visible:opacity-100")}
                        />
                      }
                    />
                  ) : (
                    <Icon className={cn("size-3.5 shrink-0", notion.icon)} />
                  )}
                  <span className="truncate">{label}</span>
                </>
              )}
              {/* Below xl the Tags column is hidden, so its menu sits beside "Entry" instead. */}
              {column === "entry" && showTags ? (
                <span className="ml-auto flex min-w-0 xl:hidden">
                  <TagFilter popoverKey="changelog-tags-narrow" tags={tags} />
                </span>
              ) : null}
            </EntryCell>
          );
        })}
      </div>
    </li>
  );
}
