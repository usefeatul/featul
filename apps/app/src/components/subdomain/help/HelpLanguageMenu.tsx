"use client";

import { useState } from "react";
import Link from "next/link";
import { helpLocale } from "@featul/api/help/locales";
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover";
import { CaretDownIcon } from "@/components/global/icons";
import { helpArticleHref } from "./content";

/** Each language has its own address, so these are links. */
export function HelpLanguageMenu({
  articleSlug,
  addresses,
  locale,
  locales,
}: {
  articleSlug: string;
  /** A translation's own address words, where it has them. */
  addresses: Record<string, string>;
  locale: string;
  locales: string[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Read in another language"
          className="inline-flex cursor-pointer items-center gap-1 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span lang={locale}>{helpLocale(locale)?.name ?? locale}</span>
          <CaretDownIcon className="size-3" />
        </button>
      </PopoverTrigger>
      <PopoverContent list align="start" className="w-fit min-w-0">
        <PopoverList>
          {locales.map((code) => (
            <PopoverListItem key={code} as="div" data-selected={code === locale} className="p-0">
              <Link
                href={helpArticleHref(addresses[code] ?? articleSlug, code)}
                hrefLang={code}
                lang={code}
                aria-current={code === locale ? "page" : undefined}
                onClick={() => setOpen(false)}
                className="relative flex-1 py-1.5 pl-2 pr-3"
              >
                {helpLocale(code)?.name ?? code}
              </Link>
            </PopoverListItem>
          ))}
        </PopoverList>
      </PopoverContent>
    </Popover>
  );
}
