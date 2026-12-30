"use client";

import React, { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import { cn } from "@featul/ui/lib/utils";
import { peekColumn, peekTitleClass } from "@/components/global/peek/blocks";
import { BarTip, barButtonClass } from "@/components/requests/page/RequestBar";
import { ClosePeekIcon, DotsIcon, DownIcon, ExpandIcon, UpIcon } from "@/components/requests/page/icons";
import { notion, peekBodyClass } from "@/components/requests/page/notion";
import { usePeekKeys } from "@/hooks/usePeekKeys";
import type { PeekControls } from "./InsightTable";

export type PeekMenuItem = { label: string; icon: ReactNode } & ({ href: string; copy?: never } | { copy: string; href?: never });

function Menu({ items }: { items: PeekMenuItem[] }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied");
    } catch {
      toast.error("Couldn't copy it");
    }
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <BarTip label="More actions">
        <PopoverTrigger asChild>
          <button type="button" aria-label="More actions" className={barButtonClass}>
            <DotsIcon />
          </button>
        </PopoverTrigger>
      </BarTip>
      <PopoverContent list align="end" className="w-fit min-w-0">
        <PopoverList>
          {items.map((item) =>
            item.href !== undefined ? (
              <PopoverListItem
                key={item.label}
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  router.push(item.href!);
                }}
              >
                {item.icon}
                <span className="text-sm">{item.label}</span>
              </PopoverListItem>
            ) : (
              <PopoverListItem
                key={item.label}
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  void copy(item.copy!);
                }}
              >
                {item.icon}
                <span className="text-sm">{item.label}</span>
              </PopoverListItem>
            ),
          )}
        </PopoverList>
      </PopoverContent>
    </Popover>
  );
}

/** A help center row written out as a page: the bar, then its title and blocks. */
export function InsightPeek({
  label,
  controls,
  actions,
  menu,
  title,
  children,
}: {
  label: string;
  controls: PeekControls;
  /** Text actions and icons, before the menu. */
  actions?: ReactNode;
  menu: PeekMenuItem[];
  title: string;
  children: ReactNode;
}) {
  const { position, onPrev, onNext, onClose, href } = controls;
  usePeekKeys({ onPrev, onNext, onClose });

  return (
    <aside aria-label={label} className={peekBodyClass}>
      <div className={cn("flex h-12 shrink-0 items-center gap-0.5 px-3 sm:px-4", notion.font)}>
        <BarTip label="Close" shortcut="Esc">
          <button type="button" aria-label="Close" onClick={onClose} className={barButtonClass}>
            <ClosePeekIcon />
          </button>
        </BarTip>
        <BarTip label="Open as full page">
          <Link href={href} aria-label="Open as full page" className={barButtonClass}>
            <ExpandIcon />
          </Link>
        </BarTip>
        <span aria-hidden className="mx-1 h-4 w-px bg-[#E9E9E7] dark:bg-white/[0.09]" />
        <BarTip label="Previous" shortcut="Z">
          <button type="button" aria-label="Previous" disabled={!onPrev} onClick={onPrev} className={barButtonClass}>
            <UpIcon />
          </button>
        </BarTip>
        <BarTip label="Next" shortcut="X">
          <button type="button" aria-label="Next" disabled={!onNext} onClick={onNext} className={barButtonClass}>
            <DownIcon />
          </button>
        </BarTip>
        <span className={cn("hidden min-w-0 truncate pl-1.5 text-[13px] leading-4 tabular-nums sm:block", notion.faint)}>{position}</span>
        <div className="flex-1" />
        {actions}
        <Menu items={menu} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <article className={cn("flex flex-col pt-3 pb-16", peekColumn, notion.font, notion.text)}>
          <h1 className={cn(peekTitleClass, "pt-3.5 pb-2.5", notion.text)}>{title}</h1>
          <div className="flex flex-col gap-4">{children}</div>
        </article>
      </div>
    </aside>
  );
}
