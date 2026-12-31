"use client";

import React from "react";
import { Drawer } from "vaul";
import { cn } from "@featul/ui/lib/utils";
import { SearchIcon } from "@/components/global/icons";
import StatusIcon from "@/components/requests/StatusIcon";
import { notion } from "@/components/requests/page/notion";

type Option<T extends string> = { value: T; label: string };
type BoardOption = { value: string; label: string; dot?: string };

/** Search shows in the board step once there are enough boards to look for. */
const BOARD_SEARCH_FROM = 6;

const CARD = "flex flex-col overflow-hidden rounded-xl bg-white dark:bg-[#2A2A2A]";
const CARD_ROW = "flex h-[46px] w-full cursor-pointer items-center gap-3 px-4 text-left text-[15px] leading-5";
const CARD_LINE = "shadow-[inset_0_1px_0_#F1F1EF] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]";
const LABEL = "px-8 pb-1.5 text-xs font-medium leading-4";

function Chevron({ back = false }: { back?: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 10 10" className={cn("size-2.5 shrink-0", back && "size-4 rotate-180")}>
      <path d="M3.5 2 6.5 5 3.5 8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function Tick() {
  return (
    <svg aria-hidden viewBox="0 0 14 14" className="size-4 shrink-0">
      <path d="M3 7.3l2.6 2.6L11 4.4" fill="none" stroke="#2383E2" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Radio({ on }: { on: boolean }) {
  return on ? (
    <span aria-hidden className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#2383E2]">
      <svg viewBox="0 0 12 12" className="size-3">
        <path d="M2.6 6.2l2.2 2.2L9.4 3.8" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  ) : (
    <span aria-hidden className="size-5 shrink-0 rounded-full shadow-[inset_0_0_0_1.5px_#D3D1CB] dark:shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.2)]" />
  );
}

/** The top row of a step: something on each side and the step's name between. */
function Bar({ left, title, right }: { left: React.ReactNode; title: string; right?: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center px-3 pt-3 pb-3.5">
      <div className="justify-self-start">{left}</div>
      <Drawer.Title className={cn("m-0 text-base font-semibold leading-5", notion.text)}>{title}</Drawer.Title>
      <div className="justify-self-end">{right}</div>
    </div>
  );
}

const textButton = "flex h-9 cursor-pointer items-center gap-0.5 rounded-lg px-2 text-[15px] leading-5 focus-visible:outline-2 focus-visible:outline-ring";

/**
 * The roadmap's filters on a phone, as a bottom sheet (Paper "Sheet C" with "Sheet D"'s steps):
 * status in a card you tap, board and sort as rows that open their own list. Choices apply as
 * they're made; Done closes the sheet.
 */
export function RoadmapFilterSheet<F extends string, S extends string>({
  open,
  onOpenChange,
  filters,
  filter,
  onFilter,
  counts,
  boards,
  board,
  onBoard,
  boardCounts,
  sorts,
  sort,
  onSort,
  onReset,
  canReset,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filters: Array<Option<F>>;
  filter: F;
  onFilter: (value: F) => void;
  /** How many in each status; left out where the list doesn't know. */
  counts?: Record<F, number>;
  boards: BoardOption[];
  board: string;
  onBoard: (value: string) => void;
  boardCounts: Record<string, number>;
  sorts: Array<Option<S>>;
  sort: S;
  onSort: (value: S) => void;
  onReset: () => void;
  canReset: boolean;
}) {
  const [step, setStep] = React.useState<"main" | "board" | "sort">("main");
  const [boardQuery, setBoardQuery] = React.useState("");

  const change = (next: boolean) => {
    onOpenChange(next);
    // Opens on the first step every time.
    if (!next) {
      setStep("main");
      setBoardQuery("");
    }
  };

  const boardLabel = boards.find((b) => b.value === board)?.label ?? "All boards";
  const sortLabel = sorts.find((s) => s.value === sort)?.label ?? "";
  const needle = boardQuery.trim().toLowerCase();
  const shownBoards = needle ? boards.filter((b) => b.label.toLowerCase().includes(needle)) : boards;
  const total = Object.values(boardCounts).reduce((sum, n) => sum + n, 0);

  const back = (
    <button type="button" onClick={() => setStep("main")} className={cn(textButton, notion.text)}>
      <Chevron back />
      Filter
    </button>
  );

  return (
    <Drawer.Root open={open} onOpenChange={change}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/35" />
        <Drawer.Content
          aria-describedby={undefined}
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col rounded-t-[18px] bg-[#F7F7F5] pb-[max(16px,env(safe-area-inset-bottom))] outline-none dark:bg-[#202020]",
            notion.font,
          )}
        >
          <div aria-hidden className="mx-auto mt-2 h-[5px] w-9 shrink-0 rounded-full bg-[#DCDBD8] dark:bg-white/15" />

          {step === "main" ? (
            <div className="flex min-h-0 flex-col overflow-y-auto">
              <Bar
                left={
                  <button
                    type="button"
                    onClick={onReset}
                    disabled={!canReset}
                    className={cn(textButton, notion.label, "disabled:cursor-default disabled:opacity-40")}
                  >
                    Reset
                  </button>
                }
                title="Filter"
                right={
                  <button type="button" onClick={() => change(false)} className={cn(textButton, "font-semibold text-[#2383E2]")}>
                    Done
                  </button>
                }
              />
              <span className={cn(LABEL, notion.faint)}>Status</span>
              <div role="radiogroup" aria-label="Status" className={cn(CARD, "mx-4")}>
                {filters.map(({ value, label }, i) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={filter === value}
                    onClick={() => onFilter(value)}
                    className={cn(CARD_ROW, i > 0 && CARD_LINE)}
                  >
                    {value === "all" ? (
                      <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0 text-[#9B9A97]">
                        <rect x="2" y="2" width="5" height="5" rx="1.5" fill="currentColor" />
                        <rect x="9" y="2" width="5" height="5" rx="1.5" fill="currentColor" />
                        <rect x="2" y="9" width="5" height="5" rx="1.5" fill="currentColor" />
                        <rect x="9" y="9" width="5" height="5" rx="1.5" fill="currentColor" />
                      </svg>
                    ) : (
                      <StatusIcon status={value} className="size-4 shrink-0" />
                    )}
                    <span className={cn("flex-1", notion.text, filter === value && "font-medium")}>{label}</span>
                    {counts ? <span className={cn("text-sm tabular-nums", notion.faint)}>{counts[value]}</span> : null}
                    <Radio on={filter === value} />
                  </button>
                ))}
              </div>
              <span className={cn(LABEL, "pt-[18px]", notion.faint)}>Show</span>
              <div className={cn(CARD, "mx-4 mb-2")}>
                {boards.length > 1 ? (
                  <button type="button" onClick={() => setStep("board")} className={CARD_ROW}>
                    <span className={cn("flex-1", notion.text)}>Board</span>
                    <span className={notion.faint}>{boardLabel}</span>
                    <span className="text-[#B4B4B0] dark:text-[#6A6A6A]">
                      <Chevron />
                    </span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setStep("sort")}
                  className={cn(CARD_ROW, boards.length > 1 && CARD_LINE)}
                >
                  <span className={cn("flex-1", notion.text)}>Sort by</span>
                  <span className={notion.faint}>{sortLabel}</span>
                  <span className="text-[#B4B4B0] dark:text-[#6A6A6A]">
                    <Chevron />
                  </span>
                </button>
              </div>
            </div>
          ) : null}

          {step === "board" ? (
            <div className="flex min-h-0 flex-col">
              <Bar left={back} title="Board" />
              {boards.length >= BOARD_SEARCH_FROM ? (
                <label className="mx-4 mb-2 flex h-[38px] shrink-0 items-center gap-2 rounded-[10px] bg-white px-3 dark:bg-[#2A2A2A]">
                  <SearchIcon className={cn("size-3.5 shrink-0", notion.icon)} />
                  <input
                    type="search"
                    value={boardQuery}
                    onChange={(event) => setBoardQuery(event.target.value)}
                    placeholder="Search boards"
                    aria-label="Search boards"
                    className={cn(
                      "h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none [&::-webkit-search-cancel-button]:hidden",
                      "placeholder:text-[#9B9A97] dark:placeholder:text-[#7F7F7F]",
                      notion.text,
                    )}
                  />
                </label>
              ) : null}
              <div role="radiogroup" aria-label="Board" className={cn(CARD, "mx-4 mb-2 min-h-0 overflow-y-auto")}>
                {[{ value: "all", label: "All boards" } as BoardOption, ...shownBoards].map((option, i) => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={board === option.value}
                    onClick={() => {
                      onBoard(option.value);
                      setStep("main");
                    }}
                    className={cn(CARD_ROW, "h-[50px]", i > 0 && CARD_LINE)}
                  >
                    <span
                      aria-hidden
                      className="flex size-[22px] shrink-0 items-center justify-center rounded-md bg-[#F1F1EF] dark:bg-white/[0.06]"
                    >
                      {option.dot ? (
                        <span className={cn("size-2.5 rounded-[3px]", option.dot)} />
                      ) : (
                        <svg viewBox="0 0 12 12" className="size-3 text-[#9B9A97]">
                          <rect x="1" y="1" width="4" height="4" rx="1" fill="currentColor" />
                          <rect x="7" y="1" width="4" height="4" rx="1" fill="currentColor" />
                          <rect x="1" y="7" width="4" height="4" rx="1" fill="currentColor" />
                          <rect x="7" y="7" width="4" height="4" rx="1" fill="currentColor" />
                        </svg>
                      )}
                    </span>
                    <span className={cn("min-w-0 flex-1 truncate", notion.text, board === option.value && "font-medium")}>
                      {option.label}
                    </span>
                    <span className={cn("text-sm tabular-nums", notion.faint)}>
                      {option.value === "all" ? total : (boardCounts[option.value] ?? 0)}
                    </span>
                    <span className="flex w-4 justify-end">{board === option.value ? <Tick /> : null}</span>
                  </button>
                ))}
                {shownBoards.length === 0 ? (
                  <p className={cn("m-0 px-4 py-3 text-sm", notion.faint)}>No boards match.</p>
                ) : null}
              </div>
            </div>
          ) : null}

          {step === "sort" ? (
            <div className="flex min-h-0 flex-col">
              <Bar left={back} title="Sort by" />
              <div role="radiogroup" aria-label="Sort by" className={cn(CARD, "mx-4 mb-2")}>
                {sorts.map(({ value, label }, i) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={sort === value}
                    onClick={() => {
                      onSort(value);
                      setStep("main");
                    }}
                    className={cn(CARD_ROW, i > 0 && CARD_LINE)}
                  >
                    <span className={cn("flex-1", notion.text, sort === value && "font-medium")}>{label}</span>
                    <span className="flex w-4 justify-end">{sort === value ? <Tick /> : null}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
