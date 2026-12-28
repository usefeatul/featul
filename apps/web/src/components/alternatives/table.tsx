import type { ReactNode } from "react";
import Link from "next/link";
import { tableClass, tableWrapClass } from "@/components/landing/shared";
import { AlternativeIcon } from "@featul/ui/icons/alternative";
import { FeatulLogoIcon } from "@featul/ui/icons/featul-logo";
import { cn } from "@featul/ui/lib/utils";
import type { FeatureSupport } from "@/config/alternatives";
import { StatusIcon, featureSupportLabel } from "./icon";

export function ComparisonTable({
  caption,
  title,
  action,
  children,
  className,
}: {
  caption: string;
  /** Visible label above the table. */
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  /** Widths only; the look comes from the shared table style. */
  className?: string;
}) {
  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      {title || action ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          {title ? (
            <p className="text-base font-semibold text-foreground">{title}</p>
          ) : null}
          {action}
        </div>
      ) : null}
      <div
        className={cn(
          tableWrapClass,
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        )}
        role="region"
        aria-label={caption}
        tabIndex={0}
      >
        <table className={cn(tableClass, className)}>
          <caption className="sr-only">{caption}</caption>
          {children}
        </table>
      </div>
    </div>
  );
}

const STATUS_COLUMN_CLASS = "w-20 text-center sm:w-40";

export function ComparisonStatusHeader({
  name,
  href,
  slug,
  featured = false,
  layout = "stack",
}: {
  name: string;
  href?: string;
  slug?: string;
  featured?: boolean;
  layout?: "stack" | "inline";
}) {
  const mark = featured ? (
    <FeatulLogoIcon className="size-6 shrink-0 text-primary" size={24} />
  ) : slug ? (
    <AlternativeIcon
      slug={slug}
      alt=""
      size={24}
      className="size-6 shrink-0 object-cover"
    />
  ) : null;

  const label = (
    <span
      className={cn(
        "inline-flex items-center gap-2",
        layout === "stack" && "flex-col gap-1.5 text-xs sm:text-sm",
      )}
    >
      {mark}
      {name}
    </span>
  );

  if (!href) return label;

  return (
    <Link
      href={href}
      target={href.startsWith("http") ? "_blank" : undefined}
      rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
      className="inline-flex underline-offset-4 hover:underline"
    >
      {label}
    </Link>
  );
}

export function ComparisonStatusCell({ value }: { value: FeatureSupport }) {
  const label = featureSupportLabel(value);
  return (
    <span className="inline-flex items-center justify-center" title={label}>
      <StatusIcon value={value} />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export { STATUS_COLUMN_CLASS };
