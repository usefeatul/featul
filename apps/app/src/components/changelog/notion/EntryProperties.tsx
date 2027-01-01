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
  ChevronPropIcon,
  FlagPropIcon,
  LinkPropIcon,
  PersonPropIcon,
  StatusPropIcon,
  TagsPropIcon,
} from "@/components/requests/page/icons";
import { FLAG_COLOR, FLAG_KIND, longDate, notion, notionChip, tagColor } from "@/components/requests/page/notion";
import { FlagMenuList } from "@/components/requests/meta/FlagsPicker";
import {
  CHANGELOG_FLAG_VISUALS,
  getActiveChangelogFlags,
  type ChangelogFlagKey,
  type ChangelogFlags,
} from "@/components/global/flag-visuals";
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

const valueClass = cn(
  "-mx-1.5 flex min-h-[30px] min-w-0 max-w-full cursor-pointer flex-wrap items-center gap-1.5 rounded-[4px] px-1.5 text-left text-sm focus-visible:outline-2 focus-visible:outline-ring",
  notion.hover,
  notion.text,
);

function Row({
  icon: Icon,
  label,
  children,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start">
      <dt
        className={cn(
          // One line tall, so a value that runs to several lines lines up with its label.
          "flex h-[34px] w-36 shrink-0 items-center gap-2 text-sm sm:w-[150px]",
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

/** Pinned and Featured as chips; a click opens the menu that turns them on and off. */
function FlagsValue({ flags, onChange }: { flags: ChangelogFlags; onChange: (patch: ChangelogFlags) => void }) {
  const active = getActiveChangelogFlags(flags);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" className={valueClass} aria-label="Manage flags">
          {active.length === 0 ? (
            <Placeholder>Empty</Placeholder>
          ) : (
            active.map(({ key, label, Icon }) => (
              <span
                key={key}
                className={cn(
                  "inline-flex h-[22px] max-w-48 items-center gap-1.5 rounded-[4px] px-[7px]",
                  notionChip[FLAG_COLOR[FLAG_KIND[key]]].chip,
                )}
              >
                <Icon aria-hidden className="size-3 shrink-0" />
                <span className="truncate">{label}</span>
              </span>
            ))
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent list align="start" className="w-fit min-w-0">
        <FlagMenuList
          flags={CHANGELOG_FLAG_VISUALS}
          value={flags}
          onToggle={(key: ChangelogFlagKey) => onChange({ [key]: !flags[key] })}
        />
      </PopoverContent>
    </Popover>
  );
}

export type EntryPropertiesProps = {
  workspaceSlug: string;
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
  /** Pinned and Featured; left out until the entry has been saved. */
  flags?: ChangelogFlags;
  onFlagsChange?: (patch: ChangelogFlags) => void;
};

/** What an entry is filed under, one line each, as on a Notion page. */
export function EntryProperties(props: EntryPropertiesProps) {
  const { workspaceSlug, flags, onFlagsChange } = props;
  const [showMore, setShowMore] = useState(false);
  const hasFlags = Boolean(flags && getActiveChangelogFlags(flags).length > 0);
  // Flags stay folded away until one is set or asked for, as on a request.
  const showFlags = Boolean(flags && onFlagsChange) && (showMore || hasFlags);
  return (
    <dl className="m-0 flex flex-col">
      <Row icon={StatusPropIcon} label="Status">
        <EntryStatusChip group={props.group} />
      </Row>
      <Row icon={CalendarPropIcon} label="Publish on">
        <ScheduleValue
          isDraft={props.isDraft}
          scheduledAt={props.scheduledAt}
          publishedAt={props.publishedAt}
          onSchedule={props.onSchedule}
        />
      </Row>
      <Row icon={TagsPropIcon} label="Tags">
        <TagsValue tags={props.tags} selected={props.selectedTags} onChange={props.onTagsChange} />
      </Row>
      <Row icon={PersonPropIcon} label="Author">
        <AuthorsValue members={props.members} authorIds={props.authorIds} onChange={props.onAuthorsChange} />
      </Row>
      <Row icon={LinkPropIcon} label="Linked requests">
        <LinkedRequests key={props.entryId} workspaceSlug={workspaceSlug} ids={props.relatedPostIds} onChange={props.onRelatedChange} />
      </Row>
      <Row icon={DomainIcon} label="Page address">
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
      {showFlags && flags && onFlagsChange ? (
        <Row icon={FlagPropIcon} label="Flags">
          <FlagsValue flags={flags} onChange={onFlagsChange} />
        </Row>
      ) : null}
      {flags && onFlagsChange && !hasFlags ? (
        <button
          type="button"
          aria-expanded={showMore}
          onClick={() => setShowMore((open) => !open)}
          className={cn(
            "-mx-1.5 flex min-h-[34px] w-fit cursor-pointer items-center gap-2 rounded-[4px] px-1.5 text-sm leading-[18px] transition-colors focus-visible:outline-2 focus-visible:outline-ring",
            notion.faint,
            notion.hover,
          )}
        >
          <ChevronPropIcon className={cn("size-4 shrink-0 transition-transform", showMore && "rotate-90")} />
          {showMore ? "Hide Flags" : "1 more property"}
        </button>
      ) : null}
    </dl>
  );
}
