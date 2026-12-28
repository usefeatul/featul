"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { ChevronDown, Menu, X } from "lucide-react";
import FeatulLogoIcon from "@featul/ui/icons/featul-logo";
import { cn } from "@featul/ui/lib/utils";
import { APP_URL, AUTH_SIGN_IN_URL, LIVE_DEMO_URL } from "@/config/auth";
import { DOCS_HOME_HREF } from "@/config/docsNav";
import { focusRingClass, yellowButtonClass } from "./shared";

type MenuLink = { name: string; href: string };
type MenuEntry = MenuLink | { name: string; items: MenuLink[] };

const entries: MenuEntry[] = [
  {
    name: "Features",
    items: [
      { name: "Feedback boards", href: "/#feedback" },
      { name: "Product roadmap", href: "/#roadmap" },
      { name: "Product changelog", href: "/#changelog" },
      { name: "Help center", href: "/#help" },
      { name: "Works with Claude", href: "/#claude" },
    ],
  },
  {
    name: "Resources",
    items: [
      { name: "Docs", href: DOCS_HOME_HREF },
      { name: "Blog", href: "/blog" },
      { name: "Use cases", href: "/use-cases" },
      { name: "Free tools", href: "/tools" },
      { name: "Definitions", href: "/definitions" },
      { name: "Comparisons", href: "/alternatives" },
    ],
  },
  { name: "Integrations", href: "/integrations" },
  { name: "Pricing", href: "/pricing" },
  { name: "Changelog", href: `${LIVE_DEMO_URL}/changelog` },
];

const rowClass = "flex min-h-16 w-full items-center justify-between gap-4 text-left text-lg font-medium text-[#101A33]";
const footerButtonClass = "flex h-13 items-center justify-center rounded-xl text-base font-semibold";

/** The menu below the large breakpoint: a plain white screen that opens in place, with the actions at its foot. */
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  // A window widened past the breakpoint has the full navbar again.
  useEffect(() => {
    if (!open) return;
    const wide = window.matchMedia("(min-width: 1024px)");
    const close = () => wide.matches && setOpen(false);
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, [open]);

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setExpanded(null);
      }}
    >
      <Dialog.Trigger
        aria-label="Open menu"
        className={cn("flex size-10 items-center justify-center rounded-[10px] bg-white/10 text-white lg:hidden", focusRingClass)}
      >
        <Menu className="size-5" aria-hidden />
      </Dialog.Trigger>

      <Dialog.Portal>
        {/* Also what stops the page behind from scrolling. */}
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-white" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-[60] flex flex-col bg-white"
        >
          <Dialog.Title className="sr-only">Menu</Dialog.Title>

          <div className="flex h-19 shrink-0 items-center justify-between border-b border-[#E8E8E8] px-5 sm:px-8">
            <Dialog.Close asChild>
              <Link href="/" aria-label="Featul home" className={cn("flex items-center gap-2.5 text-[#0B1E40]", focusRingClass)}>
                <FeatulLogoIcon size={28} className="text-[#2F7BD8]" />
                <span className="font-[family-name:var(--font-bricolage)] text-2xl font-bold tracking-tight">Featul</span>
              </Link>
            </Dialog.Close>
            <Dialog.Close
              aria-label="Close menu"
              className={cn("flex size-11 items-center justify-center rounded-[10px] border border-[#E2E2E2] bg-white text-[#101A33] [box-shadow:#0B1E4014_0_2px_4px]", focusRingClass)}
            >
              <X className="size-5" aria-hidden />
            </Dialog.Close>
          </div>

          <nav aria-label="Menu" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-2 sm:px-8">
            <ul>
              {entries.map((entry) => (
                <li key={entry.name} className="border-b border-[#EEEEEE]">
                  {"items" in entry ? (
                    <>
                      <button
                        type="button"
                        aria-expanded={expanded === entry.name}
                        onClick={() => setExpanded((current) => (current === entry.name ? null : entry.name))}
                        className={cn(rowClass, "cursor-pointer", focusRingClass)}
                      >
                        {entry.name}
                        <ChevronDown
                          aria-hidden
                          className={cn("size-5 text-[#6B6A63] transition-transform motion-reduce:transition-none", expanded === entry.name && "rotate-180")}
                        />
                      </button>
                      {expanded === entry.name ? (
                        <ul className="pb-3 animate-in fade-in slide-in-from-top-1 duration-200 motion-reduce:animate-none">
                          {entry.items.map((link) => (
                            <li key={link.name}>
                              <Dialog.Close asChild>
                                <Link href={link.href} className={cn("flex min-h-11 items-center text-base text-[#3D4761]", focusRingClass)}>
                                  {link.name}
                                </Link>
                              </Dialog.Close>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </>
                  ) : (
                    <Dialog.Close asChild>
                      <Link href={entry.href} className={cn(rowClass, focusRingClass)}>
                        {entry.name}
                      </Link>
                    </Dialog.Close>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <div className="grid shrink-0 grid-cols-2 gap-3 border-t border-[#E8E8E8] px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8">
            <Dialog.Close asChild>
              <Link
                href={AUTH_SIGN_IN_URL}
                className={cn(footerButtonClass, "border border-[#E2E2E2] bg-white text-[#101A33] [box-shadow:#0B1E4014_0_2px_4px]", focusRingClass)}
              >
                Sign in
              </Link>
            </Dialog.Close>
            <Dialog.Close asChild>
              <Link href={APP_URL} data-sln-event="cta: start for free clicked" className={cn(yellowButtonClass, footerButtonClass, focusRingClass)}>
                Start free
              </Link>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
