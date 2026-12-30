"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { Calendar, type CalendarDayButton } from "@featul/ui/components/calendar";
import { Popover, PopoverAnchor, PopoverContent } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { CrumbSeparatorIcon } from "@/components/global/icons";
import { CalendarPropIcon } from "@/components/requests/page/icons";
import { notion } from "@/components/requests/page/notion";
import { formatTyped, parseWhen } from "@/lib/changelog/when";

const SUGGESTIONS = ["tomorrow", "next monday", "in 2 weeks"];
/** The room the calendar needs beside the picker; with less, it opens underneath. */
const FLYOUT_ROOM = 280;

const card = "border border-[#E9E9E7] bg-white shadow-[0_12px_32px_rgba(15,15,15,0.14)] dark:border-white/[0.09] dark:bg-[#252525] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)]";
const line = "border-t border-[#E9E9E7] dark:border-white/[0.08]";
const rowClass = "flex h-[30px] w-full cursor-pointer items-center gap-2 rounded-[6px]! px-2 text-left text-[13.5px]";
const highlighted = "bg-[#37352F]/[0.06] dark:bg-white/[0.07]";

const timeText = (date: Date) => date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

function dayText(date: Date, now: Date) {
  // The year only matters once the month alone could mean the one just gone.
  const far = date.getTime() - now.getTime() > 330 * 86_400_000;
  return date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", ...(far ? { year: "numeric" } : {}) });
}

function suggestionDetail(phrase: string, date: Date) {
  const day =
    phrase === "tomorrow"
      ? date.toLocaleDateString("en-US", { weekday: "short" })
      : date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${day}, ${timeText(date)}`;
}

/** The day `picked` with another day's date, keeping its time. */
function onDay(picked: Date, day: Date) {
  const next = new Date(day);
  next.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
  return next;
}

function DayButton({ day: _day, modifiers, className: _className, ...props }: ComponentProps<typeof CalendarDayButton>) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (modifiers.focused) ref.current?.focus();
  }, [modifiers.focused]);

  return (
    <button
      ref={ref}
      {...props}
      type="button"
      className="group/day flex h-[30px] w-(--cell-size) cursor-pointer items-center justify-center outline-none disabled:cursor-default"
    >
      <span
        className={cn(
          "flex size-[26px] items-center justify-center text-[13px] tabular-nums group-focus-visible/day:outline-2 group-focus-visible/day:outline-ring",
          modifiers.selected
            ? "rounded-[6px]! bg-[#2383E2] font-semibold text-white"
            : modifiers.today
              ? "rounded-full bg-[#EB5757] font-semibold text-white"
              : modifiers.disabled
                ? cn("rounded-[6px]!", notion.placeholder)
                : cn("rounded-[6px]! group-hover/day:bg-[#37352F]/[0.06] dark:group-hover/day:bg-white/[0.07]", modifiers.outside ? notion.faint : notion.text),
        )}
      >
        {props.children}
      </span>
    </button>
  );
}

// Kept outside the component: new ones on each render would remount the days and drop their focus.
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

type CalendarBoxProps = {
  picked: Date;
  month: Date;
  onMonthChange: (month: Date) => void;
  /** `byPointer` when a click picked it, so typing can carry on. */
  onPickDay: (day: Date, byPointer: boolean) => void;
  onPickTime: (value: string) => void;
  onSchedule: () => void;
  canSchedule: boolean;
};

function CalendarBox({ picked, month, onMonthChange, onPickDay, onPickTime, onSchedule, canSchedule }: CalendarBoxProps) {
  const pad = (value: number) => String(value).padStart(2, "0");
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <>
      <div className="flex justify-center px-3 pt-2 pb-2">
        <Calendar
          mode="single"
          required
          selected={picked}
          onSelect={(day, _trigger, _modifiers, event) => onPickDay(day, "detail" in event && event.detail > 0)}
          month={month}
          onMonthChange={onMonthChange}
          disabled={{ before: today }}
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
            today: "",
            outside: "",
            disabled: "",
          }}
        />
      </div>
      <div className={cn("flex items-center gap-2 px-3 py-2.5", line)}>
        <input
          type="time"
          aria-label="Publish time"
          value={`${pad(picked.getHours())}:${pad(picked.getMinutes())}`}
          onChange={(event) => onPickTime(event.target.value)}
          className={cn(
            "h-[30px] rounded-[6px]! border border-[#E9E9E7] bg-transparent px-2 text-base outline-none focus:border-[#2383E2] sm:text-[13.5px] dark:border-white/[0.09] dark:[color-scheme:dark] [&::-webkit-calendar-picker-indicator]:hidden",
            notion.text,
          )}
        />
        <button
          type="button"
          onClick={onSchedule}
          disabled={!canSchedule}
          className="ml-auto h-[30px] cursor-pointer rounded-[6px]! bg-[#2383E2] px-3 text-[13.5px] font-medium text-white transition-colors hover:bg-[#0077D4] focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-40"
        >
          Schedule
        </button>
      </div>
    </>
  );
}

type Option = {
  key: string;
  label: string;
  detail?: string;
  icon?: ReactNode;
  trailing?: ReactNode;
  run: () => void;
};

/**
 * Says when an entry goes out: type it, such as "fri 3pm", or open the calendar beside the list.
 * The calendar follows what is typed, and a day clicked there is written back into the field.
 */
export function SchedulePicker({
  scheduledAt,
  onSchedule,
  onDone,
}: {
  scheduledAt: Date | null;
  onSchedule: (date: Date | null) => void;
  /** Called once something is picked or removed. */
  onDone: () => void;
}) {
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const byKeyboard = useRef(false);

  const [now, setNow] = useState(() => new Date());
  const [initial] = useState(() => (scheduledAt ? formatTyped(scheduledAt, now) : ""));
  const [text, setText] = useState(initial);
  // What the calendar shows: the last time that could be read, else tomorrow morning.
  const [picked, setPicked] = useState(() => scheduledAt ?? parseWhen("tomorrow", now)!.date);
  const [month, setMonth] = useState(picked);
  const [active, setActive] = useState<number | null>(null);
  const [calendar, setCalendar] = useState<"left" | "right" | "below" | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const typed = text !== initial && text.trim() !== "";
  const read = typed ? parseWhen(text, now) : null;
  const passed = Boolean(read && read.date <= now);

  const send = (date: Date | null) => {
    // Time has moved on since the field was last read.
    if (date && date.getTime() <= Date.now()) {
      setNow(new Date());
      return;
    }
    onSchedule(date);
    onDone();
  };

  const show = (date: Date) => {
    setPicked(date);
    setMonth(date);
  };

  const changeText = (value: string) => {
    const at = new Date();
    setNow(at);
    setText(value);
    setActive(null);
    const next = parseWhen(value, at);
    if (next) show(next.date);
  };

  /** A pick in the calendar is written into the field, to be sent with Return. */
  const write = (date: Date) => {
    const at = new Date();
    setNow(at);
    setText(formatTyped(date, at));
    setActive(null);
    setPicked(date);
  };

  const toggleCalendar = () => {
    // Return goes back to what was typed rather than to this row.
    setActive(null);
    if (calendar) {
      setCalendar(null);
      return;
    }
    const box = panelRef.current?.getBoundingClientRect();
    if (box && window.innerWidth - box.right >= FLYOUT_ROOM) setCalendar("right");
    else setCalendar(box && box.left >= FLYOUT_ROOM ? "left" : "below");
  };

  const suggestions: Option[] = SUGGESTIONS.map((phrase) => ({ phrase, date: parseWhen(phrase, now)!.date }))
    .filter(({ phrase, date }) =>
      typed ? phrase.startsWith(text.trim().toLowerCase()) : date.getTime() !== scheduledAt?.getTime(),
    )
    .map(({ phrase, date }) => ({
      key: phrase,
      label: phrase,
      detail: suggestionDetail(phrase, date),
      run: () => send(date),
    }));

  let results = suggestions;
  let note: string | null = null;
  if (read && !passed) {
    results = [
      { key: "typed", label: `Schedule for ${dayText(read.date, now)}`, detail: timeText(read.date), run: () => send(read.date) },
    ];
  } else if (read) {
    const today = read.date.toDateString() === now.toDateString();
    const tomorrow = new Date(read.date);
    tomorrow.setDate(tomorrow.getDate() + 1);
    note = today ? `${timeText(read.date)} today has passed.` : "That time has passed.";
    results = today
      ? [{ key: "tomorrow", label: "Tomorrow", detail: timeText(tomorrow), run: () => send(tomorrow) }]
      : [];
  } else if (typed && suggestions.length === 0) {
    note = "Couldn’t read that. Try “fri 3pm”, “jan 12” or “in 2 days”.";
  }

  const actions: Option[] = [
    {
      key: "calendar",
      label: calendar ? "Close calendar" : "Open calendar",
      icon: <CalendarPropIcon className={cn("size-[15px] shrink-0", notion.icon)} />,
      // Points to where the calendar is, or will most likely be.
      trailing: (
        <CrumbSeparatorIcon
          className={cn("size-3", calendar === "left" && "rotate-180", calendar === "below" && "rotate-90", notion.icon)}
        />
      ),
      run: toggleCalendar,
    },
    ...(scheduledAt ? [{ key: "remove", label: "Remove schedule", run: () => send(null) }] : []),
  ];
  const options = [...results, ...actions];
  // With a schedule already set, a stray Return must not move it.
  const current = active ?? (scheduledAt && !typed ? -1 : 0);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive(current < 0 && step < 0 ? options.length - 1 : (current + step + options.length) % options.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      byKeyboard.current = true;
      options[current]?.run();
    }
  };

  const calendarBox = (
    <CalendarBox
      picked={picked}
      month={month}
      onMonthChange={setMonth}
      onPickDay={(day, byPointer) => {
        write(onDay(picked, day));
        setMonth(day);
        if (byPointer) inputRef.current?.focus();
      }}
      onPickTime={(value) => {
        if (!value) return;
        const [hours = 0, minutes = 0] = value.split(":").map(Number);
        const next = new Date(picked);
        next.setHours(hours, minutes, 0, 0);
        write(next);
      }}
      onSchedule={() => send(picked)}
      canSchedule={(!typed || Boolean(read)) && picked > now}
    />
  );

  const renderOption = (option: Option, index: number) => {
    const button = (
      <button
        id={`${listId}-${option.key}`}
        type="button"
        role="option"
        aria-selected={index === current}
        tabIndex={-1}
        // Focus stays in the field, so typing can carry on.
        onMouseDown={(event) => event.preventDefault()}
        onMouseMove={() => setActive(index)}
        onClick={() => {
          byKeyboard.current = false;
          option.run();
        }}
        className={cn(rowClass, index === current && highlighted, notion.text)}
      >
        {option.icon}
        <span className="shrink-0 truncate">{option.label}</span>
        <span className={cn("min-w-0 flex-1 truncate", notion.faint)}>{option.detail}</span>
        {option.trailing ?? (option.detail && index === current ? <span aria-hidden className={cn("text-xs", notion.faint)}>↵</span> : null)}
      </button>
    );

    if (option.key !== "calendar") return <div key={option.key}>{button}</div>;

    return (
      <Popover
        key={option.key}
        open={calendar === "left" || calendar === "right"}
        onOpenChange={(open) => !open && setCalendar(null)}
      >
        <PopoverAnchor asChild>{button}</PopoverAnchor>
        <PopoverContent
          unstyled
          side={calendar === "left" ? "left" : "right"}
          sideOffset={10}
          collisionPadding={8}
          aria-label="Calendar"
          className={cn("w-[264px] rounded-[10px]!", card)}
          // Opened by pointer, typing stays in the field; by keyboard, focus moves to the calendar.
          onOpenAutoFocus={(event) => {
            if (!byKeyboard.current) event.preventDefault();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            inputRef.current?.focus();
          }}
          // The field and list beside it are part of the same picker.
          onInteractOutside={(event) => {
            if (panelRef.current?.contains(event.target as Node)) event.preventDefault();
          }}
        >
          {calendarBox}
        </PopoverContent>
      </Popover>
    );
  };

  return (
    <div ref={panelRef} className={cn("flex w-[300px] max-w-[calc(100vw-1rem)] flex-col gap-1.5", notion.font)}>
      <label
        className={cn(
          "flex h-8 shrink-0 cursor-text items-center gap-2 rounded-[6px]! border bg-white px-2.5 dark:bg-[#252525]",
          passed ? "border-[#EB5757]" : "border-[#2383E2]",
        )}
      >
        <input
          ref={inputRef}
          role="combobox"
          aria-label="Publish on"
          aria-expanded
          aria-controls={listId}
          aria-activedescendant={options[current] ? `${listId}-${options[current].key}` : undefined}
          aria-invalid={passed || undefined}
          autoComplete="off"
          spellCheck={false}
          maxLength={60}
          placeholder="Try “fri 3pm”"
          value={text}
          onChange={(event) => changeText(event.target.value)}
          onKeyDown={onKeyDown}
          className={cn("min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-[#9B9A97] sm:text-sm dark:placeholder:text-[#6F6F6F]", notion.text)}
        />
        <kbd className={cn("shrink-0 font-sans text-[11.5px] [@media(hover:none)]:hidden", notion.faint)}>Esc</kbd>
      </label>

      <div className={cn("max-h-[calc(var(--radix-popover-content-available-height)-3rem)] overflow-y-auto rounded-[10px]!", card)}>
        <div role="listbox" id={listId} aria-label="When to publish">
          {note || results.length ? (
            <div className="p-1">
              {note ? (
                <p role="status" className={cn("px-2 py-1.5 text-[12.5px] leading-[17px]", passed ? "text-[#C4554D] dark:text-[#F08D8D]" : notion.label)}>
                  {note}
                </p>
              ) : null}
              {results.map((option, index) => renderOption(option, index))}
            </div>
          ) : null}
          <div className={cn("p-1", (note || results.length) && line)}>
            {actions.map((option, index) => renderOption(option, results.length + index))}
          </div>
        </div>
        {calendar === "below" ? <div className={line}>{calendarBox}</div> : null}
        <p className={cn("px-3 py-2 text-[11.5px]", line, notion.faint)}>Publishing emails your subscribers.</p>
      </div>
    </div>
  );
}
