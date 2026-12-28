import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { focusRingClass } from "@/components/landing/shared";

/** Pill link back to the index of a section. */
export function BackToIndexLink({
  href,
  children,
}: {
  href: string;
  children: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border-[1.5px] border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary/60 hover:text-primary",
        focusRingClass,
      )}
    >
      {children}
      <span aria-hidden>→</span>
    </Link>
  );
}
