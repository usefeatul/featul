"use client";

import { useState, type ComponentType, type ReactNode } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar";
import {
  Popover,
  PopoverContent,
  PopoverList,
  PopoverListItem,
  PopoverTrigger,
} from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { DomainIcon } from "@/components/global/icons";
import { TagDot } from "@/components/global/tag";
import {
  CalendarPropIcon,
  LinkPropIcon,
  PersonPropIcon,
  StatusPropIcon,
  TagsPropIcon,
} from "@/components/requests/page/icons";
import { longDate, notion, notionChip, tagColor } from "@/components/requests/page/notion";
import { useInBrowser } from "@/hooks/useInBrowser";
import type { ChangelogGroup } from "@/lib/changelog/view";
import type { WorkspaceTag } from "@/types/changelog";
import type { Member } from "@/types/team";
import { randomAvatarUrl } from "@/utils/avatar";
import { getInitials } from "@/utils/user";
import { EntryUrlRow } from "../EntryUrlRow";
import { formatSchedule } from "../ScheduleForm";
import { EntryStatusChip } from "./ChangelogRow";
import { LinkedRequests } from "./LinkedRequests";
import { SchedulePicker } from "./SchedulePicker";

export type EntrySize = "peek" | "page";

const valueClass = cn(
  "-mx-1.5 flex min-h-[30px] min-w-0 max-w-full cursor-pointer flex-wrap items-center gap-1.5 rounded-[4px] px-1.5 text-left text-sm focus-visible:outline-2 focus-visible:outline-ring",
  notion.hover,
  notion.text,
);

function Row({
  icon: Icon,
  label,
  size,
  children,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  size: EntrySize;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start">
      <dt
        className={cn(
          // One line tall, so a value that runs to several lines lines up with its label.
          "flex h-[34px] w-36 shrink-0 items-center gap-2 text-sm",
          size === "page" ? "sm:w-40" : "sm:w-[150px]",
          notion.label,
        )}
      >
        <Icon className={cn("size-4 shrink-0", notion.icon)} />
        <span className="truncate">{label}</span>
      </dt>
      <dd className="m-0 flex min-h-[34px] min-w-0 flex-1 flex-wrap content-center items-center gap-x-1.5 py-0.5">{children}</dd>
    </div>
  );
}

const Placeholder = ({ children }: { children: ReactNode }) => <span className={notion.placeholder}>{children}</span>;

export function memberName(member: Member) {
  return member.name || member.email?.split("@")[0] || "Member";
}

/** Members who can be credited. */
export const activeMembers = (members: Member[] = []) =>
  members.filter((member) => member.userId && member.isActive !== false);

function MemberAvatar({ member }: { member: Member }) {
  const name = memberName(member);
  return (
    <Avatar className="size-5 shrink-0 bg-muted">
      <AvatarImage src={member.image || randomAvatarUrl(member.userId)} alt="" />
      <AvatarFallback className="text-[9px]">{getInitials(name)}</AvatarFallback>
    </Avatar>
  );
}

function Tick({ on }: { on: boolean }) {
  return on ? <span className="ml-auto pl-3 text-xs">✓</span> : null;
}

function ScheduleValue({
  isDraft,
  scheduledAt,
  publishedAt,
  onSchedule,
}: {
  isDraft: boolean;
  scheduledAt: Date | null;
  publishedAt: Date | null;
  onSchedule: (date: Date | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const inBrowser = useInBrowser();

  if (!isDraft) {
    return (
      <span className={cn("text-sm", notion.text)}>
        {publishedAt ? `Published ${longDate.format(publishedAt)}` : "Published"}
      </span>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className={valueClass}>
          {scheduledAt ? (inBrowser ? formatSchedule(scheduledAt) : " ") : <Placeholder>Not scheduled</Placeholder>}
        </button>
      </PopoverTrigger>
      {/* Pulled up over the value, so the field stands where the value was. */}
      <PopoverContent unstyled align="start" sideOffset={-31} collisionPadding={8} className="w-auto">
        <SchedulePicker scheduledAt={scheduledAt} onSchedule={onSchedule} onDone={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

function TagsValue({
  tags,
  selected,
  onChange,
}: {
  tags: WorkspaceTag[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const picked = tags.filter((tag) => selected.includes(tag.id));
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" className={valueClass} aria-label="Change tags">
          {picked.length === 0 ? (
            <Placeholder>Empty</Placeholder>
          ) : (
            picked.map((tag) => (
              <span
                key={tag.id}
                className={cn(
                  "inline-flex h-[22px] max-w-48 items-center rounded-[4px] px-[7px]",
                  notionChip[tagColor(tag.slug || tag.name)].chip,
                )}
              >
                <span className="truncate">{tag.name}</span>
              </span>
            ))
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent list align="start" className="w-fit min-w-0">
        {tags.length === 0 ? (
          <div className="p-2 text-xs text-muted-foreground">No tags yet. Add them in changelog settings.</div>
        ) : (
          <PopoverList>
            {tags.map((tag) => {
              const on = selected.includes(tag.id);
              return (
                <PopoverListItem
                  key={tag.id}
                  role="menuitemcheckbox"
                  aria-checked={on}
                  onClick={() => onChange(on ? selected.filter((id) => id !== tag.id) : [...selected, tag.id])}
                >
                  <TagDot />
                  <span className="max-w-40 truncate text-sm">{tag.name}</span>
                  <Tick on={on} />
                </PopoverListItem>
              );
            })}
          </PopoverList>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** Credited authors. At least one stays selected. */
function AuthorsValue({
  members,
  authorIds,
  onChange,
}: {
  members: Member[];
  authorIds: string[];
  onChange: (ids: string[]) => void;
}) {
  const picked = authorIds
    .map((id) => members.find((member) => member.userId === id))
    .filter((member): member is Member => Boolean(member));
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" className={valueClass} aria-label="Change authors">
          {picked.length === 0 ? (
            <Placeholder>{members.length === 0 && authorIds.length > 0 ? "Loading…" : "Empty"}</Placeholder>
          ) : (
            picked.map((member) => (
              <span key={member.userId} className="inline-flex min-w-0 items-center gap-1.5 pr-1">
                <MemberAvatar member={member} />
                <span className="truncate">{memberName(member)}</span>
              </span>
            ))
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent list align="start" className="w-fit min-w-0">
        <PopoverList>
          {members.map((member) => {
            const on = authorIds.includes(member.userId);
            const locked = on && authorIds.length === 1;
            return (
              <PopoverListItem
                key={member.userId}
                role="menuitemcheckbox"
                aria-checked={on}
                aria-disabled={locked || undefined}
                title={locked ? "An entry needs at least one author" : undefined}
                className={cn(locked && "cursor-default")}
                onClick={() => {
                  if (locked) return;
                  onChange(on ? authorIds.filter((id) => id !== member.userId) : [...authorIds, member.userId]);
                }}
              >
                <MemberAvatar member={member} />
                <span className="max-w-48 truncate text-sm">{memberName(member)}</span>
                <Tick on={on} />
              </PopoverListItem>
            );
          })}
        </PopoverList>
      </PopoverContent>
    </Popover>
  );
}

export type EntryPropertiesProps = {
  workspaceSlug: string;
  size: EntrySize;
  group: ChangelogGroup;
  isDraft: boolean;
  scheduledAt: Date | null;
  publishedAt: Date | null;
  onSchedule: (date: Date | null) => void;
  tags: WorkspaceTag[];
  selectedTags: string[];
  onTagsChange: (ids: string[]) => void;
  members: Member[];
  authorIds: string[];
  onAuthorsChange: (ids: string[]) => void;
  relatedPostIds: string[];
  onRelatedChange: (ids: string[]) => void;
  entryId?: string;
  entrySlug: string;
  onEntrySlugChange: (slug: string) => void;
};

/** What an entry is filed under, one line each, as on a Notion page. */
export function EntryProperties(props: EntryPropertiesProps) {
  const { size, workspaceSlug } = props;
  return (
    <dl className="m-0 flex flex-col">
      {/* The full page says the status in its top bar. */}
      {size === "peek" ? (
        <Row size={size} icon={StatusPropIcon} label="Status">
          <EntryStatusChip group={props.group} />
        </Row>
      ) : null}
      <Row size={size} icon={CalendarPropIcon} label="Publish on">
        <ScheduleValue
          isDraft={props.isDraft}
          scheduledAt={props.scheduledAt}
          publishedAt={props.publishedAt}
          onSchedule={props.onSchedule}
        />
      </Row>
      <Row size={size} icon={TagsPropIcon} label="Tags">
        <TagsValue tags={props.tags} selected={props.selectedTags} onChange={props.onTagsChange} />
      </Row>
      <Row size={size} icon={PersonPropIcon} label="Author">
        <AuthorsValue members={props.members} authorIds={props.authorIds} onChange={props.onAuthorsChange} />
      </Row>
      <Row size={size} icon={LinkPropIcon} label="Linked requests">
        <LinkedRequests key={props.entryId} workspaceSlug={workspaceSlug} ids={props.relatedPostIds} onChange={props.onRelatedChange} />
      </Row>
      <Row size={size} icon={DomainIcon} label="Page address">
        <span className={cn("flex min-w-0 flex-1 flex-wrap items-center", notion.text)}>
          <EntryUrlRow
            // A new address from the first save starts the field over.
            key={props.entrySlug}
            variant="property"
            icon={null}
            workspaceSlug={workspaceSlug}
            entryId={props.entryId}
            entrySlug={props.entrySlug}
            isPublished={!props.isDraft}
            onSaved={props.onEntrySlugChange}
          />
        </span>
      </Row>
    </dl>
  );
}
