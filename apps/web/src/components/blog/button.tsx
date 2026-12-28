import { useMemo } from "react";
import { cn } from "@featul/ui/lib/utils";
import { UpIcon } from "@featul/ui/icons/up";
import type { ScrollBehaviorOption } from "../../types/reading";

type ReadingProgressButtonProps = {
  percent: number;
  position: "top" | "bottom";
  className?: string;
  scrollBehavior: ScrollBehaviorOption;
};

export function ReadingProgressButton({
  percent,
  position,
  className,
  scrollBehavior,
}: ReadingProgressButtonProps) {
  const isTop = position === "top";
  const posClass = useMemo(
    () => (isTop ? "top-4" : "bottom-4 sm:bottom-6"),
    [isTop]
  );
  const ariaLabel = useMemo(() => `Reading progress ${percent}%`, [percent]);

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-label={ariaLabel}
      className={cn(
        "fixed left-1/2 -translate-x-1/2 z-50",
        posClass,
        className
      )}
      style={
        isTop ? undefined : { bottom: "calc(env(safe-area-inset-bottom) + 1rem)" }
      }
      >
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: scrollBehavior })}
        title="Scroll to top"
        className={cn(
          "inline-flex min-h-10 cursor-pointer items-center gap-3 rounded-full",
          "bg-[#0B1E40] text-white",
          "px-4 py-2 text-xs font-semibold [box-shadow:#0B1E4059_0_12px_30px_-10px]",
          "border-[1.5px] border-[#2F7BD8]"
        )}
      >
        <UpIcon className="size-3.5" aria-hidden />
        <span className="tabular-nums">{percent}%</span>
      </button>
    </div>
  );
}