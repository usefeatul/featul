"use client";

import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@featul/ui/components/avatar";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { Plus } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { randomAvatarUrl } from "@/utils/avatar";
import { getInitials } from "@/utils/user";
import type { HelpPerson } from "../types";

function Face({ person, className }: { person: HelpPerson; className?: string }) {
  return (
    <Avatar className={cn("relative size-5 shrink-0 rounded-[999px] bg-muted", className)}>
      <AvatarImage src={person.image || randomAvatarUrl(person.id)} alt="" />
      <AvatarFallback className="text-[9px]">{getInitials(person.name || "Unknown")}</AvatarFallback>
    </Avatar>
  );
}

/** Up to three faces, overlapping. */
export function AuthorFaces({ people }: { people: HelpPerson[] }) {
  return (
    <span className="flex shrink-0 -space-x-1.5">
      {people.slice(0, 3).map((person) => (
        <Face key={person.id} person={person} className="ring-2 ring-background" />
      ))}
    </span>
  );
}

const first = (person: HelpPerson) => (person.name || "Unknown").split(" ")[0];

/** "Jamie Lee", "Jamie and Maya", "Jamie, Maya +2". */
export function authorNames(people: HelpPerson[]) {
  const [one, two] = people;
  if (!one) return "Unknown";
  if (!two) return one.name || "Unknown";
  return people.length === 2 ? `${first(one)} and ${first(two)}` : `${first(one)}, ${first(two)} +${people.length - 2}`;
}

function Chip({ person }: { person: HelpPerson }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <Face person={person} />
      <span className="truncate">{person.name || "Unknown"}</span>
    </span>
  );
}

/** The "Authors" property. Without `onChange` it only shows them. */
export function AuthorsValue({
  authors,
  members = [],
  userId,
  onChange,
}: {
  authors: HelpPerson[];
  /** Who can be picked. */
  members?: HelpPerson[];
  /** Whoever is looking, for "Add yourself". */
  userId?: string;
  onChange?: (authors: HelpPerson[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const text = cn("text-sm leading-[18px]", notion.text);

  if (!onChange) {
    return (
      <span className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 py-1", text)}>
        {authors.map((person) => (
          <Chip key={person.id} person={person} />
        ))}
      </span>
    );
  }

  // Someone credited who has since left still shows, so they can be taken off.
  const people = [...members, ...authors.filter((author) => !members.some((member) => member.id === author.id))];
  const me = people.find((person) => person.id === userId);
  const picked = (id: string) => authors.some((author) => author.id === id);
  const toggle = (person: HelpPerson) => {
    if (!picked(person.id)) return onChange([...authors, person]);
    // An article always keeps one.
    if (authors.length > 1) onChange(authors.filter((author) => author.id !== person.id));
  };
  const found = people.filter((person) => (person.name || "").toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <span className="flex min-w-0 flex-wrap items-center gap-1">
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setQuery("");
        }}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={`Authors: ${authors.map((author) => author.name).join(", ")}`}
            className={cn(
              "-mx-1.5 flex min-h-[30px] min-w-0 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 rounded-[5px] px-1.5 py-1 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring",
              text,
              notion.hover,
            )}
          >
            {authors.map((person) => (
              <Chip key={person.id} person={person} />
            ))}
          </button>
        </PopoverTrigger>
        <PopoverContent list align="start" className="w-fit min-w-0">
          {/* A field has a width of its own, which would widen the menu past the names. */}
          <div className={cn("border-b [contain:inline-size]", notion.divider)}>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search…"
              aria-label="Search team members"
              className="w-full border-0 bg-transparent px-2.5 py-2 text-sm outline-none"
            />
          </div>
          {/* The floor keeps it from jumping while a search narrows the names. */}
          <PopoverList className="w-full min-w-40 rounded-[inherit]">
            {found.map((person) => (
              <PopoverListItem key={person.id} role="menuitemcheckbox" aria-checked={picked(person.id)} onClick={() => toggle(person)}>
                <Face person={person} />
                <span className="max-w-44 truncate text-sm">{person.name || "Unknown"}</span>
                {picked(person.id) ? <span className="ml-auto pl-3 text-xs">✓</span> : null}
              </PopoverListItem>
            ))}
            {found.length === 0 ? <p className={cn("m-0 px-2 py-1.5 text-sm", notion.faint)}>Nobody by that name</p> : null}
          </PopoverList>
        </PopoverContent>
      </Popover>
      {me && !picked(me.id) ? (
        <button
          type="button"
          onClick={() => onChange([...authors, me])}
          className={cn(
            "ml-2 inline-flex h-6 cursor-pointer items-center gap-1 rounded-[5px] px-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring",
            notion.label,
            notion.hover,
          )}
        >
          <Plus className="size-3.5" />
          Add yourself
        </button>
      ) : null}
    </span>
  );
}
