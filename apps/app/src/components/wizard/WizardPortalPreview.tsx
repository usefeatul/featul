"use client"

import React from "react"
import { Button } from "@featul/ui/components/button"
import { raisedSurfaceClass } from "@featul/ui/lib/overlay"
import { cn } from "@featul/ui/lib/utils"
import { Avatar, AvatarFallback } from "@featul/ui/components/avatar"
import {
  ArrowBigUp,
  BoardIcon,
  ChangelogIcon,
  CommentsIcon,
  FeatulLogoIcon,
  IdeaIcon,
  MoonIcon,
  RoadmapIcon,
  RssIcon,
  SearchIcon,
  SunIcon,
} from "@/components/global/icons"
import { ShortcutKey } from "@/components/global/keys"
import { HelpCollectionIcon } from "@/components/help/icons"
import StatusIcon from "@/components/requests/StatusIcon"
import { notion, notionIcon } from "@/components/requests/page/notion"
import { navLinkActiveClass, navLinkClass, navLinkIdleClass } from "@/components/subdomain/DomainHeader"
import { StatusChip } from "@/components/subdomain/StatusChip"
import { helpCoverTint, helpIconColor } from "@/components/subdomain/help/content"
import { WebsiteFavicon } from "./WebsiteFavicon"

/** Width of the preview card, and of the desktop window the portal is laid out in before zooming down. */
export const PREVIEW_CARD_WIDTH = 640
const VIEWPORT_WIDTH = 1120
/** Height of the page below the header, so every step fills the same window and longer pages run off the bottom. */
const PAGE_HEIGHT = 800

/** New workspaces start on the blue brand colour (`getBrandingBySlug`'s fallback). */
export const PREVIEW_BRAND_PRIMARY = "#4d96e8"

/** Portal container gutter at that width (`Container`'s `lg:px-16`). */
const gutter = "px-16"

const SAMPLE_POSTS = [
  { title: "Dark mode for the dashboard", body: "It would be great to switch the whole dashboard to a dark theme for late-night work.", votes: 128, status: "planned", board: "Features", comments: 12, author: "Maya Chen", when: "2d ago" },
  { title: "Slack notifications", body: "Post a message to our team channel whenever a new request comes in.", votes: 96, status: "progress", board: "Features", comments: 8, author: "Leo Park", when: "4d ago" },
  { title: "Export data to CSV", body: "We need to pull all requests into a spreadsheet for our quarterly review.", votes: 71, status: "review", board: "Bugs", comments: 4, author: "Sam Ortiz", when: "Sep 5" },
  { title: "Two-factor login", body: "Let us require an authenticator app for everyone on the team.", votes: 54, status: "completed", board: "Features", comments: 6, author: "Ava Brooks", when: "Sep 2" },
  { title: "Search breaks on special characters", body: "Typing a # or & into search returns nothing, even for posts that contain them.", votes: 23, status: "pending", board: "Bugs", comments: 2, author: "Noah Kim", when: "Aug 28" },
]

const BOARD_ROWS = [
  { name: "Bugs", count: 112, dot: "bg-sky-500" },
  { name: "Features", count: 183, dot: "bg-emerald-500" },
]

const STATUS_ROWS = [
  { status: "pending", label: "Pending", count: 64 },
  { status: "review", label: "In review", count: 41 },
  { status: "planned", label: "Planned", count: 38 },
  { status: "progress", label: "In progress", count: 22 },
  { status: "completed", label: "Completed", count: 117 },
  { status: "closed", label: "Closed", count: 13 },
]

const HELP_TOPICS = [
  { name: "Getting started", icon: "sparkles", count: 4, description: "Post your first idea and see how voting works." },
  { name: "Account and billing", icon: "card", count: 3, description: "Sign in, change your email and manage your plan." },
  { name: "Integrations", icon: "puzzle", count: 2, description: "Connect Slack, GitHub and the tools you use." },
  { name: "Privacy and data", icon: "shield", count: 2, description: "What we keep, who sees it and how to remove it." },
]

/**
 * Lays its children out in a desktop-width window and zooms them down to the card, so the copies
 * below can use the portal's own desktop classes and sizes. Responsive variants follow the real
 * viewport, not this one, so the copies spell out the desktop values instead.
 */
export function DesktopViewport({
  children,
  className,
  page = false,
}: {
  children: React.ReactNode
  className?: string
  /** The page under the header: fixed window height, overflow clipped. */
  page?: boolean
}) {
  return (
    <div
      style={{
        width: VIEWPORT_WIDTH,
        height: page ? PAGE_HEIGHT : undefined,
        zoom: PREVIEW_CARD_WIDTH / VIEWPORT_WIDTH,
      }}
      className={cn(page && "overflow-hidden", className)}
    >
      {children}
    </div>
  )
}

/** Signed-out desktop `DomainHeader`. */
export function PortalHeaderPreview({
  domain,
  name,
  active,
}: {
  domain: string
  name: string
  active: "Feedback" | "Help"
}) {
  return (
    <header className="relative z-20 bg-background/85 backdrop-blur-md">
      <div className={cn("flex h-14 w-full items-center gap-6", gutter)}>
        <span className="flex min-w-0 items-center gap-2.5">
          {domain.trim() ? (
            <WebsiteFavicon domain={domain} className="size-8 rounded-lg object-cover" />
          ) : (
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground">
              {name[0]?.toUpperCase()}
            </span>
          )}
          <span className="truncate text-[15px] font-semibold tracking-tight">{name}</span>
        </span>
        <nav className="flex items-center gap-0.5">
          {(["Feedback", "Roadmap", "Changelog", "Help"] as const).map((tab) => (
            <span
              key={tab}
              className={cn(
                navLinkClass,
                tab === active ? navLinkActiveClass : navLinkIdleClass,
              )}
            >
              {tab}
            </span>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <Button
            asChild
            variant="card"
            size="icon-sm"
            className={cn(raisedSurfaceClass, "h-8.5 w-56 justify-start gap-2.5 px-3.5 text-sm font-normal text-muted-foreground")}
          >
            <span>
              <SearchIcon className="size-4" size={16} />
              <span className="min-w-0 truncate text-left font-normal text-muted-foreground">Search feedback…</span>
              <span className="ml-auto inline-flex shrink-0 items-center gap-1">
                <ShortcutKey>⌘</ShortcutKey>
                <ShortcutKey>K</ShortcutKey>
              </span>
            </span>
          </Button>
          <Button asChild variant="ghost" size="icon-sm" className="text-muted-foreground dark:bg-transparent">
            <span>
              <MoonIcon className="size-4 dark:hidden" />
              <SunIcon className="hidden size-4 dark:block" />
            </span>
          </Button>
          <Button asChild size="sm" variant="ghost" className="text-muted-foreground dark:bg-transparent">
            <span>Sign in</span>
          </Button>
          <Button asChild size="sm" className="px-3">
            <span>Sign up</span>
          </Button>
        </div>
      </div>
    </header>
  )
}

/** Desktop feedback home (`SubdomainListLayout`): heading, sort links, post rows, and the rail. */
export function FeedbackHomePreview({ name }: { name: string }) {
  return (
    <div className={cn("grid grid-cols-[minmax(0,1fr)_236px] items-start gap-10 py-8", gutter)}>
      <div className="flex min-w-0 flex-col">
        <div className="mb-5 min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Feedback</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Share ideas, vote on what matters to you, and follow along as {name} builds.
          </p>
        </div>
        <div className="mb-2 flex items-center gap-4">
          {["Top", "New", "Oldest"].map((sort) => (
            <span
              key={sort}
              className={cn("py-1 text-sm", sort === "Top" ? "font-semibold text-foreground" : "text-muted-foreground")}
            >
              {sort}
            </span>
          ))}
        </div>
        <div className="divide-y divide-border/60 border-t border-border/60 dark:divide-white/[0.07] dark:border-white/[0.07]">
          {SAMPLE_POSTS.map((post) => (
            <article key={post.title} className="flex gap-5 px-3 py-4">
              <div className="min-w-0 flex-1">
                <h3 className="text-[15px] font-semibold leading-snug text-foreground">{post.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{post.body}</p>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
                  <StatusChip status={post.status} />
                  <span className="inline-flex items-center gap-1.5">
                    <span className="text-muted-foreground/50">·</span>
                    <span className="truncate">{post.board}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <CommentsIcon aria-hidden className="size-3.5" />
                    {post.comments}
                  </span>
                  <span className="ml-auto inline-flex min-w-0 items-center gap-1.5">
                    <Avatar className="size-5">
                      <AvatarFallback className="bg-muted text-[9px] text-muted-foreground">
                        {post.author.split(" ").map((part) => part[0]).join("")}
                      </AvatarFallback>
                    </Avatar>
                    <span className="max-w-[140px] truncate font-medium text-foreground/80">{post.author}</span>
                    <span className="text-muted-foreground/70">· {post.when}</span>
                  </span>
                </div>
              </div>
              {/* `UpvoteButton`, vertical and not yet voted. */}
              <span
                className={cn(
                  raisedSurfaceClass,
                  "inline-flex h-12 w-11 shrink-0 flex-col items-center justify-center gap-0.5 self-start rounded-lg px-0 text-[13px] text-muted-foreground",
                )}
              >
                <ArrowBigUp className="h-3.5 w-3.5" fill="none" />
                <span className="font-medium tabular-nums">{post.votes}</span>
              </span>
            </article>
          ))}
        </div>
      </div>

      <aside className="min-w-0 pt-1">
        <div className="min-w-0 space-y-6">
          <Button asChild className="w-full gap-2 px-3">
            <span>
              <IdeaIcon className="size-4" />
              Share an idea
            </span>
          </Button>
          <RailGroup title="Boards" icon={<BoardIcon className="size-3.5" />}>
            <RailRow active leading={<span className="size-2 rounded-full bg-current opacity-70" />} label="All feedback" count={295} />
            {BOARD_ROWS.map((row) => (
              <RailRow key={row.name} leading={<span className={cn("size-2 rounded-full", row.dot)} />} label={row.name} count={row.count} />
            ))}
          </RailGroup>
          <RailGroup title="Status" icon={<RoadmapIcon className="size-3.5" />}>
            {STATUS_ROWS.map((row) => (
              <RailRow key={row.status} leading={<StatusIcon status={row.status} className="size-4" />} label={row.label} count={row.count} />
            ))}
          </RailGroup>
          <RailGroup title="Updates" icon={<ChangelogIcon className="size-3.5" />}>
            <RailRow leading={<ChangelogIcon className="size-4" />} label="Changelog" count={0} />
            <RailRow leading={<RssIcon className="size-4" />} label="RSS feed" />
          </RailGroup>
          <div className="flex justify-start px-2.5 pt-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <span>Powered by</span>
              <FeatulLogoIcon className="size-3.5 shrink-0" size={14} />
              <span className="font-medium text-foreground/80">featul</span>
            </span>
          </div>
        </div>
      </aside>
    </div>
  )
}

/** `DomainSidebar` group heading over its rows. */
function RailGroup({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-1.5 flex items-center gap-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/80">
        {icon}
        {title}
      </h2>
      <ul className="space-y-0.5">{children}</ul>
    </section>
  )
}

function RailRow({
  active,
  leading,
  label,
  count,
}: {
  active?: boolean
  leading: React.ReactNode
  label: string
  count?: number
}) {
  return (
    <li
      className={cn(
        "flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm",
        active ? "bg-sidebar-accent font-medium text-foreground dark:bg-white/[0.07]" : "text-muted-foreground",
      )}
    >
      <span className={cn("flex size-4 shrink-0 items-center justify-center", active && "text-primary")}>{leading}</span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {typeof count === "number" ? (
        <span className={cn("ml-auto text-xs tabular-nums", active ? "text-foreground/70" : "text-muted-foreground/70")}>
          {count}
        </span>
      ) : null}
    </li>
  )
}

/** Desktop help center home with sample collections: the sidebar, the title and ask box, then the gallery. */
export function HelpHomePreview({ name }: { name: string }) {
  return (
    <div className={cn("grid grid-cols-[15.5rem_minmax(0,1fr)] gap-12 pb-12 pt-20", gutter, notion.font)}>
      <aside className="space-y-5">
        <div className="flex h-8 items-center gap-2 rounded-[6px] bg-[#37352F]/[0.04] px-2.5 text-sm text-[#9B9A97] dark:bg-white/[0.05]">
          <SearchIcon className="size-4" size={16} />
          Search articles
        </div>
        <div>
          <p className={cn("mb-1.5 px-2 text-xs font-medium", notion.faint)}>Collections</p>
          <ul className="flex flex-col gap-px">
            {HELP_TOPICS.map((topic, i) => (
              <li
                key={topic.name}
                className={cn("flex h-[30px] items-center gap-2 rounded-[6px] pl-7 pr-2 text-sm", notion.text, i === 0 && "bg-[#37352F]/[0.06] font-medium dark:bg-white/[0.07]")}
              >
                <HelpCollectionIcon icon={topic.icon} className={cn("size-4 shrink-0", notionIcon[helpIconColor(topic.icon)])} />
                <span className="min-w-0 flex-1 truncate">{topic.name}</span>
                <span className={cn("text-xs tabular-nums", notion.faint)}>{topic.count}</span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <div className="min-w-0">
        <h1 className={cn("text-[40px] font-bold leading-[48px] tracking-[-0.02em]", notion.text)}>Help center</h1>
        <p className={cn("mt-1.5 text-base", notion.label)}>Guides and answers from the {name} team.</p>
        <div className="mt-6 flex h-11 items-center gap-2.5 rounded-[8px] bg-background px-3.5 text-[15px] text-[#9B9A97] shadow-[0_0_0_1px_rgba(15,15,15,0.1),0_2px_4px_rgba(15,15,15,0.04)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1)]">
          <SearchIcon className="size-4" size={16} />
          Search articles
        </div>
        <ul className="mt-8 grid grid-cols-2 gap-x-5 gap-y-7">
          {HELP_TOPICS.map((topic) => {
            const color = helpIconColor(topic.icon)
            return (
              <li key={topic.name} className="min-w-0">
                <span className={cn("flex h-[150px] items-center justify-center rounded-[8px]", helpCoverTint[color])}>
                  <span className="flex size-16 items-center justify-center rounded-[14px] bg-white shadow-[0_1px_2px_rgba(15,15,15,0.06),0_0_0_1px_rgba(15,15,15,0.04)] dark:bg-[#252525]">
                    <HelpCollectionIcon icon={topic.icon} className={cn("size-7", notionIcon[color])} />
                  </span>
                </span>
                <span className={cn("mt-3 block text-[15px] font-semibold", notion.text)}>{topic.name}</span>
                <span className={cn("mt-1 block text-sm", notion.label)}>{topic.description}</span>
                <span className={cn("mt-1 block text-sm tabular-nums", notion.faint)}>{topic.count} articles</span>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
