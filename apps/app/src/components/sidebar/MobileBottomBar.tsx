"use client";

import { usePathname } from "next/navigation";
import { cn } from "@featul/ui/lib/utils";
import { DrawerTrigger } from "@featul/ui/components/drawer";
import { Bell, EditIcon, HomeIcon } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import SearchAction from "@/components/requests/actions/SearchAction";
import RoadmapSearchAction from "@/components/roadmap/actions/RoadmapSearchAction";
import { InboxTrigger, useInboxDoor } from "@/components/notifications/Inbox";

const tabClassName = cn(
  "relative flex h-11 w-14 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent p-0 outline-none",
  "transition-transform active:scale-90 focus-visible:ring-2 focus-visible:ring-ring/50",
);

/** Notion's mobile bar: four icons, no labels. Home opens the drawer, which holds every page. */
export default function MobileBottomBar({ onCreate }: { onCreate: () => void }) {
  const pathname = usePathname() || "";
  const inbox = useInboxDoor();
  const Search = pathname.split("/")[3] === "roadmap" ? RoadmapSearchAction : SearchAction;

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-[#E9E9E7] bg-sidebar pb-[env(safe-area-inset-bottom)] dark:border-white/[0.07]"
    >
      <div className="flex h-14 items-center justify-around px-3">
        <ActionTooltip label="Menu" side="top">
          <DrawerTrigger asChild>
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => inbox.setOpen(false)}
              className={cn(tabClassName, inbox.open ? notion.icon : notion.text)}
            >
              <HomeIcon size={22} />
            </button>
          </DrawerTrigger>
        </ActionTooltip>
        <Search
          compact
          bare
          className={cn(
            tabClassName,
            notion.icon,
            "bg-transparent hover:bg-transparent hover:text-current dark:bg-transparent dark:hover:bg-transparent dark:hover:text-current [&_svg]:size-6",
          )}
        />
        <ActionTooltip label="Inbox" side="top">
          <InboxTrigger>
            {(unread, open) => (
              <button
                type="button"
                suppressHydrationWarning
                aria-label={unread > 0 ? `Inbox, ${unread} unread` : "Inbox"}
                className={cn(tabClassName, open ? notion.text : notion.icon)}
              >
                <Bell aria-hidden className="size-6" />
                {unread > 0 ? (
                  <span
                    aria-hidden
                    className="absolute right-[15px] top-[9px] size-2.5 rounded-full bg-primary ring-2 ring-sidebar"
                  />
                ) : null}
              </button>
            )}
          </InboxTrigger>
        </ActionTooltip>
        <ActionTooltip label="Create post" side="top">
          <button
            type="button"
            aria-label="Create post"
            aria-haspopup="dialog"
            onClick={onCreate}
            className={cn(tabClassName, notion.icon)}
          >
            <EditIcon aria-hidden className="size-6" />
          </button>
        </ActionTooltip>
      </div>
    </nav>
  );
}
