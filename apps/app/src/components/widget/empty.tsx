import type { ReactNode } from "react";
import { Illustration, type IllustrationName } from "@featul/ui/components/illustration";

export function WidgetEmpty({
  title,
  description,
  illustration = "posts",
  compact = false,
  children,
}: {
  title: string;
  description?: string;
  illustration?: IllustrationName;
  compact?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className={
        compact
          ? "flex flex-col items-center px-5 py-2 text-center"
          : "flex min-h-0 flex-1 flex-col items-center px-6 pb-8 pt-16 text-center"
      }
    >
      <Illustration
        name={illustration}
        className={`[--illo-face:rgb(var(--widget-surface))] text-[rgb(var(--widget-fg)/0.35)] ${compact ? "mb-2" : "mb-3"}`}
      />
      <p className="text-sm font-medium text-[rgb(var(--widget-fg))]">{title}</p>
      {description ? (
        <p
          className={`max-w-[240px] text-xs leading-relaxed text-[rgb(var(--widget-fg)/0.45)] ${
            compact ? "mt-1" : "mt-1.5"
          }`}
        >
          {description}
        </p>
      ) : null}
      {children}
    </div>
  );
}

export function WidgetSectionEmpty({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-6 py-8 text-center">
      <p className="text-sm text-[rgb(var(--widget-fg)/0.45)]">{children}</p>
    </div>
  );
}

export function WidgetEmptyPlaceholders() {
  const rows = [
    { meta: "w-16", title: "w-[90%]" },
    { meta: "w-12", title: "w-[72%]" },
    { meta: "w-14", title: "w-[80%]" },
  ];

  return (
    <div className="mt-6 w-full max-w-[260px] space-y-2" aria-hidden>
      {rows.map((row) => (
        <div
          key={row.title}
          className="rounded-lg bg-[rgb(var(--widget-fg)/0.04)] px-3 py-2.5 text-left"
        >
          <div className={`h-2 rounded-lg bg-[rgb(var(--widget-fg)/0.1)] ${row.meta}`} />
          <div className={`mt-2 h-2.5 rounded-lg bg-[rgb(var(--widget-fg)/0.08)] ${row.title}`} />
        </div>
      ))}
    </div>
  );
}
