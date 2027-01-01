"use client";

import React from "react";
import { cn } from "@featul/ui/lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverList,
  PopoverListItem,
  PopoverTrigger,
} from "@featul/ui/components/popover";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { notion } from "@/components/requests/page/notion";
import { BRANDING_COLORS, findColorByPrimary } from "../../../types/colors";

/*
 * Branding's visual pickers (Paper "Settings · Branding options", 4 · Visual
 * pickers): every choice is on show, as a swatch or a small picture, and one
 * click picks it.
 */

/** The swatches shown in the row; the rest are under the rainbow swatch. */
const ROW_KEYS = ["blue", "indigo", "purple", "pink", "red", "orange", "amber", "green", "teal", "gray"];

const ringClass =
  "ring-2 ring-[#2383E2] ring-offset-2 ring-offset-white dark:ring-offset-[#191919]";

const swatchClass =
  "size-5 shrink-0 cursor-pointer rounded-full transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2383E2] focus-visible:ring-offset-2 disabled:cursor-default disabled:hover:scale-100";

const sameHex = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Colour swatches, and a rainbow swatch that opens every colour we offer. */
export function ColorSwatches({
  value,
  onPick,
  disabled,
}: {
  value: string;
  onPick: (hex: string) => void;
  disabled?: boolean;
}) {
  const row = ROW_KEYS.map((key) => BRANDING_COLORS.find((c) => c.key === key)).filter(
    (c): c is (typeof BRANDING_COLORS)[number] => Boolean(c),
  );
  // A colour picked from the full list still shows as a swatch in the row.
  const current = row.some((c) => sameHex(c.primary, value)) ? null : value;
  const [open, setOpen] = React.useState(false);

  return (
    <div role="radiogroup" aria-label="Brand colour" className="flex min-w-0 flex-wrap items-center gap-2 py-1.5">
      {row.map((c) => (
        <ActionTooltip key={c.key} label={c.name}>
          <button
            type="button"
            role="radio"
            aria-checked={sameHex(c.primary, value)}
            aria-label={c.name}
            disabled={disabled}
            onClick={() => onPick(c.primary)}
            className={cn(swatchClass, sameHex(c.primary, value) && ringClass)}
            style={{ background: c.primary }}
          />
        </ActionTooltip>
      ))}
      {current ? (
        <ActionTooltip label={findColorByPrimary(current)?.name ?? current.toUpperCase()}>
          <span
            role="radio"
            aria-checked
            aria-label={findColorByPrimary(current)?.name ?? current}
            className={cn("size-5 shrink-0 rounded-full", ringClass)}
            style={{ background: current }}
          />
        </ActionTooltip>
      ) : null}
      <Popover open={open} onOpenChange={setOpen}>
        <ActionTooltip label="More colours">
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="More colours"
              disabled={disabled}
              className={swatchClass}
              style={{
                background:
                  "conic-gradient(#ef4444, #f59e0b, #eab308, #22c55e, #06b6d4, #6366f1, #a855f7, #ec4899, #ef4444)",
              }}
            />
          </PopoverTrigger>
        </ActionTooltip>
        <PopoverContent list align="start" className="w-fit">
          <PopoverList className="max-h-60 overflow-y-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {BRANDING_COLORS.map((c) => (
              <PopoverListItem
                key={c.key}
                role="menuitemradio"
                aria-checked={sameHex(c.primary, value)}
                onClick={() => {
                  setOpen(false);
                  onPick(c.primary);
                }}
              >
                <span className="size-3.5 rounded-full" style={{ background: c.primary }} />
                <span className="text-sm">{c.name}</span>
              </PopoverListItem>
            ))}
          </PopoverList>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export type Choice<K extends string> = { key: K; label: string; picture: React.ReactNode };

/** A row of small pictures to pick one from, with its name under each. */
export function ChoiceTiles<K extends string>({
  label,
  value,
  choices,
  onPick,
  disabled,
}: {
  label: string;
  value: K;
  choices: Choice<K>[];
  onPick: (key: K) => void;
  disabled?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-3 py-2">
      {choices.map((choice) => {
        const on = choice.key === value;
        return (
          <button
            key={choice.key}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onPick(choice.key)}
            className="group flex cursor-pointer flex-col items-center gap-1.5 outline-none disabled:cursor-default disabled:opacity-60"
          >
            <span
              className={cn(
                "flex h-[46px] w-[72px] overflow-hidden rounded-[7px] transition-shadow",
                on
                  ? ringClass
                  : "ring-1 ring-[#37352F]/[0.09] group-hover:ring-[#37352F]/[0.2] group-focus-visible:ring-2 group-focus-visible:ring-[#2383E2] dark:ring-white/[0.09] dark:group-hover:ring-white/[0.2]",
              )}
            >
              {choice.picture}
            </span>
            <span className={cn("text-xs leading-4", on ? cn("font-medium", notion.text) : notion.label)}>
              {choice.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** The pieces the small pictures are drawn with, for other settings that pick with pictures. */
export const bar = "h-1 shrink-0 rounded-full";
export const tileBg = "bg-[#F1F1EF] dark:bg-[#252525]";
export const tileLine = "bg-[#DDDCD9] dark:bg-[#4A4A4A]";

/** A page in one theme: the brand colour, then two lines of text. */
function ThemePage({ dark, brand, className }: { dark: boolean; brand: string; className?: string }) {
  return (
    <span className={cn("flex min-w-0 flex-1 basis-0 flex-col gap-[5px] overflow-hidden p-[9px]", dark ? "bg-[#0E0E0E]" : "bg-white", className)}>
      <span className={cn(bar, "w-[30px] max-w-full")} style={{ background: brand }} />
      <span className={cn(bar, "w-[48px] max-w-full", dark ? "bg-[#333333]" : "bg-[#E3E2E0]")} />
      <span className={cn(bar, "w-[40px] max-w-full", dark ? "bg-[#333333]" : "bg-[#E3E2E0]")} />
    </span>
  );
}

export function themeChoices(brand: string): Choice<"light" | "dark" | "system">[] {
  return [
    { key: "light", label: "Light", picture: <ThemePage dark={false} brand={brand} /> },
    { key: "dark", label: "Dark", picture: <ThemePage dark brand={brand} /> },
    {
      key: "system",
      label: "System",
      picture: (
        <>
          <ThemePage dark={false} brand={brand} className="pr-0" />
          <ThemePage dark brand={brand} className="pl-0" />
        </>
      ),
    },
  ];
}

/** The board with its sidebar on one side, drawn in the brand colour. */
function SidebarPicture({ side, brand }: { side: "left" | "right"; brand: string }) {
  return (
    <span className={cn("flex flex-1 gap-1.5 p-[7px]", tileBg, side === "right" && "flex-row-reverse")}>
      <span className="w-4 shrink-0 rounded-[3px]" style={{ background: brand }} />
      <span className="flex flex-1 flex-col gap-1">
        <span className={cn(bar, tileLine)} />
        <span className={cn(bar, "w-6", tileLine)} />
      </span>
    </span>
  );
}

export function sidebarChoices(brand: string): Choice<"left" | "right">[] {
  return [
    { key: "left", label: "Left", picture: <SidebarPicture side="left" brand={brand} /> },
    { key: "right", label: "Right", picture: <SidebarPicture side="right" brand={brand} /> },
  ];
}

/** Lines of posts, closer together or further apart. */
function SpacingPicture({ lines, gap }: { lines: number; gap: string }) {
  return (
    <span className={cn("flex flex-1 flex-col justify-center px-2.5", tileBg, gap)}>
      {Array.from({ length: lines }, (_, i) => (
        <span key={i} className={cn(bar, tileLine)} />
      ))}
    </span>
  );
}

export const spacingChoices: Choice<"compact" | "comfortable" | "spacious">[] = [
  { key: "compact", label: "Compact", picture: <SpacingPicture lines={4} gap="gap-[3px]" /> },
  { key: "comfortable", label: "Comfortable", picture: <SpacingPicture lines={3} gap="gap-1.5" /> },
  { key: "spacious", label: "Spacious", picture: <SpacingPicture lines={2} gap="gap-2.5" /> },
];
