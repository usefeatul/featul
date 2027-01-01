"use client";

import React from "react";
import type { DateRange } from "react-day-picker";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import { Calendar, type CalendarDayButton } from "@featul/ui/components/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { CrumbSeparatorIcon } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { dateToDay, dayToDate, type RoadmapDates } from "@/lib/roadmap-dates";

function DayButton({ day: _day, modifiers, className: _className, ...props }: React.ComponentProps<typeof CalendarDayButton>) {
  const edge = modifiers.range_start || modifiers.range_end;
  return (
    <button
      {...props}
      type="button"
      className={cn(
        "group/day flex h-[30px] w-(--cell-size) cursor-pointer items-center justify-center outline-none",
        modifiers.range_middle && "bg-[#2383E2]/10",
        modifiers.range_start && !modifiers.range_end && "rounded-l-[6px]! bg-[#2383E2]/10",
        modifiers.range_end && !modifiers.range_start && "rounded-r-[6px]! bg-[#2383E2]/10",
      )}
    >
      <span
        className={cn(
          "flex size-[26px] items-center justify-center rounded-[6px]! text-[13px] tabular-nums group-focus-visible/day:outline-2 group-focus-visible/day:outline-ring",
          edge
            ? "bg-[#2383E2] font-semibold text-white"
            : modifiers.today
              ? "rounded-full! bg-[#EB5757] font-semibold text-white"
              : cn("group-hover/day:bg-[#37352F]/[0.06] dark:group-hover/day:bg-white/[0.07]", modifiers.outside ? notion.faint : notion.text),
        )}
      >
        {props.children}
      </span>
    </button>
  );
}

// Kept outside the component, so the days don't remount on each render.
const calendarComponents = {
  DayButton,
  Chevron: ({ orientation }: { orientation?: string }) => (
    <CrumbSeparatorIcon className={cn("size-3.5", orientation === "left" && "rotate-180")} />
  ),
};

const navButton = cn(
  "flex size-7 cursor-pointer items-center justify-center rounded-[6px]! aria-disabled:cursor-default aria-disabled:opacity-40",
  notion.icon,
  notion.hover,
);

function toRange(dates: RoadmapDates): DateRange | undefined {
  if (!dates.start && !dates.end) return undefined;
  return { from: dayToDate((dates.start ?? dates.end)!), to: dates.end ? dayToDate(dates.end) : undefined };
}

function toDates(range: DateRange | undefined): RoadmapDates {
  return { start: range?.from ? dateToDay(range.from) : null, end: range?.to ? dateToDay(range.to) : null };
}

/**
 * Planned dates for the roadmap timeline: pick the first day, then the last.
 * Saved when the picker closes, so a half-picked range never flashes onto the portal.
 */
export default function TimelinePicker({
  postId,
  value,
  onChange,
  trigger,
}: {
  postId: string;
  value: RoadmapDates;
  onChange: (next: RoadmapDates) => void;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const [range, setRange] = React.useState<DateRange | undefined>(() => toRange(value));
  const [month, setMonth] = React.useState<Date>(() => range?.from ?? new Date());

  const save = async (next: RoadmapDates) => {
    if (next.start === value.start && next.end === value.end) return;
    const previous = value;
    onChange(next);
    try {
      const timeline = next.start || next.end ? next : null;
      const res = await client.board.updatePostMeta.$post({ postId, timeline });
      if (!res.ok) throw new Error(String(res.status));
    } catch {
      onChange(previous);
      setRange(toRange(previous));
      toast.error("Couldn't save the dates");
    }
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setRange(toRange(value));
          setMonth(toRange(value)?.from ?? new Date());
        } else {
          void save(toDates(range));
        }
      }}
    >
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="start" className={cn("w-auto p-0", notion.font)}>
        <div className="px-1 pt-1">
          <Calendar
            mode="range"
            selected={range}
            onSelect={setRange}
            month={month}
            onMonthChange={setMonth}
            weekStartsOn={1}
            formatters={{ formatWeekdayName: (date) => date.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 2) }}
            components={calendarComponents}
            className="p-0 [--cell-size:34px]"
            classNames={{
              month: "flex w-full flex-col gap-1",
              nav: "absolute top-0 right-0 flex items-center",
              button_previous: navButton,
              button_next: navButton,
              month_caption: "flex h-7 items-center pl-1.5",
              caption_label: cn("select-none text-[13.5px] font-semibold", notion.text),
              weekday: cn("flex h-6 w-(--cell-size) select-none items-center justify-center text-[11.5px] font-normal", notion.faint),
              week: "flex w-full",
              day: "p-0",
              range_start: "",
              range_end: "",
              range_middle: "",
              today: "",
              outside: "",
              selected: "",
            }}
          />
        </div>
        <div className="-mx-3 -mb-3 flex items-center justify-between gap-3 border-t border-[#E9E9E7] px-3 py-2 text-[13px] leading-4 dark:border-white/[0.08]">
          <span className={notion.faint}>{range?.from && !range.to ? "Pick the last day" : "First day, then the last"}</span>
          <button
            type="button"
            disabled={!range?.from}
            onClick={() => {
              setRange(undefined);
              setOpen(false);
              void save({ start: null, end: null });
            }}
            className={cn("cursor-pointer rounded-[4px] px-1.5 py-0.5 transition-colors disabled:cursor-default disabled:opacity-40", notion.label, notion.hover)}
          >
            Clear
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
