import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { focusRingClass } from "@/components/landing/shared";

/** Underlined link back to the index of a section, like the landing page's section links. */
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
        "group inline-flex items-center gap-1.5 rounded-sm text-base font-semibold text-[#0B1E40] underline decoration-[1.5px] underline-offset-[5px]",
        focusRingClass,
      )}
    >
      {children}
      <span aria-hidden className="transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none">→</span>
    </Link>
  );
}
