import React from "react";
import { Illustration } from "@featul/ui/components/illustration";
import { cn } from "@featul/ui/lib/utils";

export function HighlightMatch({
  text,
  query,
  className = "rounded-lg bg-primary/15 px-0.5 text-inherit",
}: {
  text: string;
  query: string;
  className?: string;
}) {
  const trimmed = query.trim();
  if (!trimmed) return <>{text}</>;

  const lowerText = text.toLowerCase();
  const lowerQuery = trimmed.toLowerCase();
  const index = lowerText.indexOf(lowerQuery);
  if (index === -1) return <>{text}</>;

  return (
    <>
      {text.slice(0, index)}
      <mark className={className}>
        {text.slice(index, index + trimmed.length)}
      </mark>
      {text.slice(index + trimmed.length)}
    </>
  );
}

export function SearchStatusMessage({
  children,
  className,
  variant = "default",
}: {
  children: React.ReactNode;
  className?: string;
  variant?: "default" | "placeholder";
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-center gap-2 px-4 py-8 text-sm",
        variant === "placeholder" ? "text-accent" : "text-muted-foreground",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** No matches: the illustration and a hint. */
export function SearchEmptyState({ title }: { title: string }) {
  return (
    <div className="relative isolate flex flex-col items-center overflow-hidden px-6 pb-7 pt-7 text-center">
      <Illustration name="search" size={56} />
      <p className="mt-3 max-w-xs truncate text-sm font-medium text-foreground">
        {title}
      </p>
      <p className="mt-1 text-xs text-accent">
        Try fewer words, or check the spelling.
      </p>
    </div>
  );
}
