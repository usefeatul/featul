"use client";

import { BarTip } from "@/components/requests/page/RequestBar";
import React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "framer-motion";
import type { HelpArticleLink, HelpTree } from "@featul/api/help/queries";
import { cn } from "@featul/ui/lib/utils";
import { ArticleIcon } from "@/components/global/icons";
import { HelpCollectionIcon } from "@/components/help/icons";
import { notion, notionIcon } from "@/components/requests/page/notion";
import { helpArticleHref, helpCollectionHref, helpIconColor } from "./content";

const UNCATEGORIZED = "__more__";

/**
 * Each help page renders its own tree, so navigating remounts it. This survives the remount
 * (client only; never read during SSR) so open collections and the rail's scroll stay put
 * instead of snapping back.
 */
const navMemory = { expanded: new Set<string>(), railScroll: 0 };

const reveal: Transition = { duration: 0.18, ease: [0.25, 0.1, 0.25, 1] };

const rowClass = cn("relative flex h-[30px] min-w-0 items-center rounded-[6px] text-sm leading-[18px] transition-colors", notion.hover);
const selectedClass = "bg-[#37352F]/[0.06] dark:bg-white/[0.07]";

function Caret({ open }: { open: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 12 12" className={cn("size-2.5 transition-transform duration-150", open ? "rotate-0" : "-rotate-90")}>
      <path d="M2.5 4 6 8l3.5-4Z" fill="currentColor" />
    </svg>
  );
}

/**
 * The help center's sidebar, as Notion draws one: collections with their coloured icons, each
 * opening in place to its articles. The current collection opens on its own; the caret opens
 * any other without leaving the page.
 */
export function HelpNavTree({
  tree,
  currentCollectionId,
  activeArticleId,
}: {
  tree: HelpTree;
  /** Collection being read; `null` means an uncategorized article. */
  currentCollectionId?: string | null;
  activeArticleId?: string;
}) {
  const reduceMotion = useReducedMotion();
  const currentKey = currentCollectionId === undefined ? undefined : (currentCollectionId ?? UNCATEGORIZED);
  const navRef = React.useRef<HTMLElement>(null);
  const [expanded, setExpanded] = React.useState<Set<string>>(() => {
    // Empty on the server and on a fresh page load, so hydration still matches.
    const remembered = typeof window === "undefined" ? [] : [...navMemory.expanded];
    return new Set([...remembered, ...(currentKey ? [currentKey] : [])]);
  });
  // Marks the article on click, before its page arrives.
  const [selectedId, setSelectedId] = React.useState(activeArticleId);
  React.useEffect(() => setSelectedId(activeArticleId), [activeArticleId]);

  // Moving to another collection opens it too; whatever the reader opened stays open.
  React.useEffect(() => {
    if (!currentKey) return;
    setExpanded((prev) => (prev.has(currentKey) ? prev : new Set(prev).add(currentKey)));
  }, [currentKey]);

  React.useEffect(() => {
    navMemory.expanded = new Set(expanded);
  }, [expanded]);

  // Put the rail back where the reader left it before the new page paints.
  React.useLayoutEffect(() => {
    const rail = navRef.current?.closest<HTMLElement>("[data-help-rail]");
    if (!rail) return;
    rail.scrollTop = navMemory.railScroll;
    const save = () => {
      navMemory.railScroll = rail.scrollTop;
    };
    rail.addEventListener("scroll", save, { passive: true });
    return () => rail.removeEventListener("scroll", save);
  }, []);

  const toggle = (key: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const groups = [
    ...tree.collections.map((c) => ({
      key: c.id,
      name: c.name,
      href: helpCollectionHref(c.slug) as string | null,
      icon: <HelpCollectionIcon icon={c.icon} className={cn("size-4 shrink-0", notionIcon[helpIconColor(c.icon)])} />,
      articles: c.articles,
    })),
    ...(tree.uncategorized.length > 0
      ? [
          {
            key: UNCATEGORIZED,
            name: "More articles",
            href: null,
            icon: <ArticleIcon className={cn("size-4 shrink-0", notion.icon)} />,
            articles: tree.uncategorized,
          },
        ]
      : []),
  ];

  return (
    <nav ref={navRef} aria-label="Help center" className={notion.font}>
      {/* An empty help center has nothing to list, so no heading either. */}
      {groups.length > 0 ? (
        <Link
          href="/help"
          className={cn("mb-1.5 flex h-6 items-center px-2 text-xs font-medium transition-colors hover:text-[#37352F] dark:hover:text-[#D4D4D4]", notion.faint)}
        >
          Collections
        </Link>
      ) : null}
      <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
        {groups.map((g) => {
          const isOpen = expanded.has(g.key);
          const isCurrent = g.key === currentKey;
          // The collection itself is the page being read, rather than one of its articles.
          const isPage = isCurrent && !activeArticleId;
          const listId = `help-nav-${g.key}`;
          const label = (
            <>
              {g.icon}
              <span className="min-w-0 flex-1 truncate">{g.name}</span>
              <span className={cn("shrink-0 text-xs tabular-nums", notion.faint)}>{g.articles.length}</span>
            </>
          );
          const labelClass = cn("flex h-full min-w-0 flex-1 items-center gap-2 pr-2 text-left", notion.text, isCurrent && "font-medium");
          return (
            <li key={g.key}>
              <div className={cn(rowClass, isPage && selectedClass)}>
                <BarTip label={isOpen ? "Collapse" : "Expand"}>
                  <button
                    type="button"
                    onClick={() => toggle(g.key)}
                    aria-expanded={isOpen}
                    aria-controls={listId}
                    aria-label={`${isOpen ? "Collapse" : "Expand"} ${g.name}`}
                    className={cn(
                      "flex h-full w-6 shrink-0 cursor-pointer items-center justify-center rounded-[4px] text-[#B4B4B0] transition-colors hover:text-[#37352F] dark:text-[#5A5A5A] dark:hover:text-[#D4D4D4]",
                    )}
                  >
                    <Caret open={isOpen} />
                  </button>
                </BarTip>
                {g.href ? (
                  <Link
                    href={g.href}
                    aria-current={isPage ? "page" : undefined}
                    onClick={() => !isOpen && toggle(g.key)}
                    className={labelClass}
                  >
                    {label}
                  </Link>
                ) : (
                  <button type="button" onClick={() => toggle(g.key)} className={cn(labelClass, "cursor-pointer")}>
                    {label}
                  </button>
                )}
              </div>
              <AnimatePresence initial={false}>
                {isOpen ? (
                  <motion.div
                    key="branch"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={reduceMotion ? { duration: 0 } : reveal}
                    className="overflow-hidden"
                  >
                    <ArticleBranch id={listId} articles={g.articles} selectedId={selectedId} onSelect={setSelectedId} />
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function ArticleBranch({
  id,
  articles,
  selectedId,
  onSelect,
}: {
  id: string;
  articles: HelpArticleLink[];
  selectedId?: string;
  onSelect: (articleId: string) => void;
}) {
  return (
    <ul id={id} className="m-0 flex list-none flex-col gap-0.5 p-0 pt-0.5 pb-1">
      {articles.map((a) => {
        const active = a.id === selectedId;
        return (
          <li key={a.id}>
            <Link
              href={helpArticleHref(a.slug)}
              aria-current={active ? "page" : undefined}
              onClick={() => onSelect(a.id)}
              className={cn(
                rowClass,
                "h-auto min-h-7 py-[5px] pl-12 pr-2",
                active ? cn(selectedClass, "font-medium", notion.text) : "text-[#5F5E5B] dark:text-[#9B9B9B]",
              )}
            >
              {a.title}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
