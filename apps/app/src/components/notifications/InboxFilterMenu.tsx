"use client";

import React from "react";
import {
  Popover,
  PopoverContent,
  PopoverList,
  PopoverListItem,
  PopoverSeparator,
  PopoverTrigger,
} from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import {
  ChangelogIcon,
  FilterIcon,
  RequestsIcon,
} from "@/components/global/icons";
import { BarTip } from "@/components/requests/page/RequestBar";
import { sidebarHeaderActionClassName } from "@/components/sidebar/styles";
import type { InboxFilter } from "./useInbox";

const SHOW: { value: InboxFilter["show"]; label: string }[] = [
  { value: "all", label: "Unread and read" },
  { value: "unread", label: "Unread only" },
  { value: "archived", label: "Archived" },
];

function Tick({ on }: { on: boolean }) {
  return on ? <span className="ml-auto pl-3 text-xs">✓</span> : null;
}

/** What the inbox shows: read state, then which kinds of mention. */
export default function InboxFilterMenu({
  filter,
  onChange,
}: {
  filter: InboxFilter;
  onChange: (next: InboxFilter) => void;
}) {
  const narrowed =
    filter.show !== "all" || !filter.requests || !filter.changelog;
  // One kind always stays on, or the inbox would show nothing at all.
  const toggle = (key: "requests" | "changelog") => {
    const other = key === "requests" ? "changelog" : "requests";
    if (filter[key] && !filter[other]) return;
    onChange({ ...filter, [key]: !filter[key] });
  };

  return (
    <Popover>
      <BarTip label={narrowed ? "Filter (on)" : "Filter"}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Filter notifications"
            className={cn(
              sidebarHeaderActionClassName,
              "cursor-pointer data-[state=open]:text-foreground",
              narrowed && "text-primary dark:text-primary",
            )}
          >
            <FilterIcon className="size-[18px]" />
          </button>
        </PopoverTrigger>
      </BarTip>
      <PopoverContent list align="end" className="w-fit min-w-0">
        <PopoverList>
          {SHOW.map((option) => (
            <PopoverListItem
              key={option.value}
              role="menuitemradio"
              aria-checked={filter.show === option.value}
              onClick={() => onChange({ ...filter, show: option.value })}
            >
              <span className="text-sm">{option.label}</span>
              <Tick on={filter.show === option.value} />
            </PopoverListItem>
          ))}
          <PopoverSeparator />
          <PopoverListItem
            role="menuitemcheckbox"
            aria-checked={filter.requests}
            onClick={() => toggle("requests")}
          >
            <RequestsIcon className="size-4 shrink-0 text-accent" />
            <span className="text-sm">Request mentions</span>
            <Tick on={filter.requests} />
          </PopoverListItem>
          <PopoverListItem
            role="menuitemcheckbox"
            aria-checked={filter.changelog}
            onClick={() => toggle("changelog")}
          >
            <ChangelogIcon className="size-4 shrink-0 text-accent" />
            <span className="text-sm">Changelog mentions</span>
            <Tick on={filter.changelog} />
          </PopoverListItem>
        </PopoverList>
      </PopoverContent>
    </Popover>
  );
}
