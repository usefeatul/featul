"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@featul/ui/lib/utils";
import { BackIcon } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { buildSettingsNavGroups, requestsBase } from "@/config/nav";

/** Where Back goes: the last page before settings, kept per tab. */
const RETURN_KEY = "featul-settings-return";

/** Remembers a page that isn't settings, so Back in the settings bar can return to it. */
export function rememberSettingsReturn(path: string) {
  try {
    sessionStorage.setItem(RETURN_KEY, path);
  } catch {
    // Storage can be off (private mode); Back then goes to requests.
  }
}

/** Shorter names where the settings window's labels don't fit under an icon. */
const SHORT: Record<string, string> = {
  "Help Center": "Help",
  "Board Settings": "Boards",
};

const tabClassName = cn(
  "flex h-11 min-w-14 shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg px-1.5 outline-none",
  "transition-transform active:scale-90 focus-visible:ring-2 focus-visible:ring-ring/50",
);
const divider = "h-9 w-px shrink-0 bg-[#E9E9E7] dark:bg-white/[0.08]";

/**
 * The phone bar on settings pages (Paper "Mobile · Settings menu"): Back stays
 * on the left, and every settings page scrolls sideways beside it, grouped like
 * the settings window. The page you're on is the bright one.
 */
export default function MobileSettingsBar({ slug, section }: { slug: string; section: string }) {
  const router = useRouter();
  const groups = React.useMemo(() => buildSettingsNavGroups(slug), [slug]);
  const activeRef = React.useRef<HTMLAnchorElement>(null);

  // Bring the open page into view, centred, without animating on arrival.
  React.useLayoutEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "center", behavior: "instant" });
  }, [section]);

  const goBack = () => {
    let path: string | null = null;
    try {
      path = sessionStorage.getItem(RETURN_KEY);
    } catch {
      path = null;
    }
    router.push(path && path.startsWith(`/workspaces/${slug}/`) ? path : requestsBase(slug));
  };

  return (
    <div className="flex h-14 items-center">
      <button
        type="button"
        onClick={goBack}
        className={cn(tabClassName, "ml-1.5 w-14", notion.icon)}
      >
        <BackIcon aria-hidden className="size-[22px]" />
        <span className="text-[10.5px] font-medium leading-[13px]">Back</span>
      </button>
      <span aria-hidden className={cn(divider, "mx-1")} />
      <div
        className={cn(
          "flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto pr-3 scrollbar-hide [-webkit-overflow-scrolling:touch]",
          "[mask-image:linear-gradient(90deg,transparent,#000_20px,#000_calc(100%-32px),transparent)]",
        )}
      >
        {groups.map((group, index) => (
          <React.Fragment key={group.title}>
            {index > 0 ? <span aria-hidden className={cn(divider, "mx-1")} /> : null}
            {group.items.map((item) => {
              const value = item.href.split("/").pop();
              const active = value === section;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  ref={active ? activeRef : undefined}
                  href={item.href}
                  replace
                  aria-current={active ? "page" : undefined}
                  className={cn(tabClassName, active ? notion.text : notion.icon)}
                >
                  <Icon className="size-[22px]" />
                  <span className={cn("whitespace-nowrap text-[10.5px] leading-[13px]", active ? "font-semibold" : "font-medium")}>
                    {SHORT[item.label] ?? item.label}
                  </span>
                </Link>
              );
            })}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
