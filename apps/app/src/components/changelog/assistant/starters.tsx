"use client";

import type { AssistantAction } from "./actions";

/** An empty chat: a question and plain rows, resting above the message box. */
export function Starters({
  actions,
  onSelect,
}: {
  actions: AssistantAction[];
  onSelect: (action: AssistantAction) => void;
}) {
  return (
    <div className="flex min-h-full flex-col justify-end px-3 pb-2 pt-4">
      <div className="px-2 pb-3.5">
        <h3 className="text-xl font-semibold leading-[26px] tracking-tight">
          What should we change?
        </h3>
        <p className="mt-1 text-[13px] leading-[18px] text-muted-foreground">
          Or select text in the entry first.
        </p>
      </div>
      {actions.map((action) => {
        const Icon = action.icon;
        return (
          <button
            key={action.label}
            type="button"
            onClick={() => onSelect(action)}
            className="flex h-[34px] shrink-0 cursor-pointer items-center gap-2.5 rounded-[8px]! px-2 text-left text-sm text-foreground/90 transition-colors hover:bg-muted"
          >
            <Icon className="size-4 shrink-0 text-muted-foreground" />
            {action.label}
          </button>
        );
      })}
    </div>
  );
}
