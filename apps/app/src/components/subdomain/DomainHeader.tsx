"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import { Button } from "@featul/ui/components/button";
import { cn } from "@featul/ui/lib/utils";
import React from "react";
import SubdomainUserDropdown from "@/components/subdomain/SubdomainUserDropdown";
import { client } from "@featul/api/client";
import NotificationsBell from "./NotificationsBell";
import SubdomainAuthModal from "./SubdomainAuthModal";
import { SearchAction } from "./SearchAction";
import { ThemeToggle } from "./ThemeToggle";
import { useSession } from "@featul/auth/client";
import type { AuthUser } from "@/types/auth";
import { hasAuthUser } from "@/utils/auth";
import { useSubdomainAuthModal } from "@/hooks/useSubdomainAuthModal";
import { getWorkspaceDashboardUrl } from "@/utils/urls";
import { Container } from "@/components/global/container";
import type { PortalMaxWidth } from "./SubdomainLayoutShell";
import { notePortalPath } from "@/lib/portal-history";
import { BulbIcon, RoadmapIcon, GiftIcon, HelpCenterIcon } from "@/components/global/icons";

type WorkspaceInfo = {
  id: string;
  name: string;
  slug: string;
  domain: string | null;
  logo: string | null;
};

/** A section tab: a soft fill marks the open one, as in Notion. No underline. */
export const navLinkClass =
  "inline-flex h-[30px] items-center rounded-md px-2.5 text-sm leading-[18px] transition-colors focus-visible:outline-2 focus-visible:outline-ring";
export const navLinkActiveClass = "bg-[#F1F1EF] font-medium text-[#37352F] dark:bg-white/[0.07] dark:text-[#D4D4D4]";
export const navLinkIdleClass =
  "text-[#787774] hover:bg-[#37352F]/[0.05] hover:text-[#37352F] dark:text-[#9B9B9B] dark:hover:bg-white/[0.05] dark:hover:text-[#D4D4D4]";

/** The header's quiet icon buttons: search and theme. */
const headerIconClass =
  "size-[30px] rounded-md px-0 text-[#37352F] hover:bg-[#37352F]/[0.06] hover:text-[#37352F] dark:text-[#D4D4D4] dark:hover:bg-white/[0.06] dark:hover:text-[#D4D4D4] [&_svg]:size-4";

/** What the desktop bar lets go of, in order, while it is too narrow: looser spacing, the name, the theme toggle, Sign up, tab padding, then the tabs scroll. */
const FOLDS = ["tight", "noname", "notheme", "nosignup", "compact", "scroll"] as const;

/**
 * Folds the bar one step at a time until it fits. Widths depend on the name, the tabs shown and
 * being signed in, so it measures rather than guessing breakpoints. Runs before paint on resize.
 */
function useFoldingBar(ref: React.RefObject<HTMLDivElement | null>, deps: unknown[]) {
  React.useLayoutEffect(() => {
    const bar = ref.current;
    if (!bar) return;
    const fit = () => {
      for (const fold of FOLDS) bar.removeAttribute(`data-${fold}`);
      if (!bar.clientWidth) return;
      for (const fold of FOLDS) {
        if (bar.scrollWidth <= bar.clientWidth) return;
        bar.setAttribute(`data-${fold}`, "");
      }
      // Scrolling as a last resort: keep the open section in view.
      bar.querySelector<HTMLElement>('nav [aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(bar);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export function DomainHeader({
  workspace,
  subdomain,
  changelogVisible: initialChangelogVisible = true,
  roadmapVisible: initialRoadmapVisible = true,
  helpVisible = false,
  initialUser,
  maxWidth = "7xl",
}: {
  workspace: WorkspaceInfo;
  subdomain: string;
  changelogVisible?: boolean;
  roadmapVisible?: boolean;
  helpVisible?: boolean;
  initialUser?: AuthUser | null;
  maxWidth?: PortalMaxWidth;
}) {
  const pathname = usePathname() || "";
  const searchParams = useSearchParams();
  // An idea opened from the roadmap is still part of the roadmap.
  const isRoadmap =
    pathname.startsWith("/roadmap") || (pathname.startsWith("/board/p/") && searchParams.get("from") === "roadmap");
  const isChangelog = pathname.startsWith("/changelog");
  const isHelp = pathname === "/help" || pathname.startsWith("/help/");
  const isFeedback = !isRoadmap && !isChangelog && !isHelp;
  React.useEffect(() => notePortalPath(pathname), [pathname]);
  const [scrolled, setScrolled] = React.useState(false);
  React.useEffect(() => {
    const update = () => setScrolled(window.scrollY > 0);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  const { data: session } = useSession();
  const sessionUser = session?.user ?? null;
  const user: AuthUser | null = sessionUser ?? initialUser ?? null;
  const isSignedIn = hasAuthUser(user);
  const roadmapVisible = Boolean(initialRoadmapVisible);
  const [changelogVisible, setChangelogVisible] = React.useState(
    Boolean(initialChangelogVisible)
  );
  const {
    isOpen: isAuthOpen,
    mode: authMode,
    redirectTo: authRedirect,
    setOpen: setAuthOpen,
    setMode: setAuthMode,
    openAuth,
  } = useSubdomainAuthModal();

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await client.changelog.visible.$get({ slug: subdomain });
        const d = (await res.json()) as { visible?: boolean } | null;
        if (active) setChangelogVisible(Boolean(d?.visible));
      } catch {
        if (active) setChangelogVisible(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [subdomain]);

  const dashboardUrl = getWorkspaceDashboardUrl(workspace.slug);

  React.useEffect(() => {
    if (isSignedIn && isAuthOpen) setAuthOpen(false);
  }, [isSignedIn, isAuthOpen, setAuthOpen]);

  const barRef = React.useRef<HTMLDivElement>(null);
  useFoldingBar(barRef, [isSignedIn, changelogVisible, roadmapVisible, helpVisible, workspace.name]);

  const navItems = [
    { href: "/", label: "Feedback", icon: BulbIcon, active: isFeedback, visible: true },
    { href: "/roadmap", label: "Roadmap", icon: RoadmapIcon, active: isRoadmap, visible: roadmapVisible },
    { href: "/changelog", label: "Changelog", icon: GiftIcon, active: isChangelog, visible: changelogVisible },
    { href: "/help", label: "Help", icon: HelpCenterIcon, active: isHelp, visible: helpVisible },
  ].filter((x) => x.visible);

  // On desktop the name gives way first when the bar runs short, such as beside the side peek.
  const brandFor = (nameClass?: string) => (
    <Link
      href="/"
      aria-label="Home"
      className="flex min-w-0 shrink-0 items-center gap-2.5 transition-opacity hover:opacity-90"
    >
      {workspace.logo ? (
        <Image
          src={workspace.logo}
          alt={workspace.name}
          width={32}
          height={32}
          className="size-8 rounded-lg object-cover"
        />
      ) : (
        <span
          aria-hidden
          className="flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
        >
          {workspace.name?.[0]?.toUpperCase()}
        </span>
      )}
      <span className={cn("max-w-32 truncate text-[15px] font-semibold tracking-tight sm:max-w-48", nameClass)}>
        {workspace.name}
      </span>
    </Link>
  );
  const brand = brandFor();

  const mobileAuthActions = isSignedIn ? (
    <>
      <NotificationsBell
        workspaceSlug={workspace.slug}
        variant="ghost"
        size="icon-sm"
        className="text-muted-foreground hover:text-foreground dark:bg-transparent"
      />
      <SubdomainUserDropdown subdomain={workspace.slug} initialUser={user || null} />
    </>
  ) : (
    <Button size="sm" className="px-3" onClick={() => openAuth("sign-in")}>
      Sign in
    </Button>
  );

  const authActions = isSignedIn ? (
    <>
      <NotificationsBell
        workspaceSlug={workspace.slug}
        variant="ghost"
        size="icon-sm"
        className="text-muted-foreground hover:text-foreground dark:bg-transparent"
      />
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="peek-fold hidden text-muted-foreground hover:text-foreground md:inline-flex dark:bg-transparent group-data-[nosignup]/header:hidden"
      >
        <Link href={dashboardUrl} target="_blank" rel="noopener noreferrer">
          Dashboard
        </Link>
      </Button>
      <SubdomainUserDropdown subdomain={workspace.slug} initialUser={user || null} />
    </>
  ) : (
    <>
      <Button
        size="sm"
        variant="ghost"
        className="h-8 rounded-md bg-[#F1F1EF] px-3 font-medium group-data-[compact]/header:px-2.5 text-[#37352F] hover:bg-[#E9E9E7] dark:bg-white/[0.07] dark:text-[#D4D4D4] dark:hover:bg-white/[0.1]"
        onClick={() => openAuth("sign-in")}
      >
        Sign in
      </Button>
      <Button size="sm" className="px-3 group-data-[nosignup]/header:hidden" onClick={() => openAuth("sign-up")}>
        Sign up
      </Button>
    </>
  );

  return (
    <header
      className={cn(
        // Phone: a grey folder strip whose open tab is the page itself; the bar scrolls away and the tabs stay.
        "sticky top-0 z-40 bg-background max-md:top-[-56px] max-md:bg-[#F1F1EF] max-md:dark:bg-[#202020]",
        // Desktop: solid, the same as the page under it; a line shows only once the page has scrolled beneath.
        "md:border-b md:transition-colors md:duration-150",
        scrolled ? "md:border-[#E9E9E7] md:dark:border-white/[0.08]" : "md:border-transparent",
      )}
    >
      <Container maxWidth={maxWidth} className="flex w-full flex-col md:h-16 md:flex-row md:items-center md:gap-3">
        {/* Phone: brand and actions, then the sections as folder tabs */}
        <div className="flex h-14 w-full items-center gap-2 md:hidden">
          <div className="min-w-0 flex-1">{brand}</div>
          <SearchAction slug={workspace.slug} appearance="toolbar" variant="ghost" className={headerIconClass} />
          {mobileAuthActions}
        </div>
        <nav
          aria-label="Portal"
          className="-mx-1.5 flex items-end overflow-x-auto [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={cn(
                "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-t-lg text-sm leading-[18px] focus-visible:outline-2 focus-visible:outline-ring",
                item.active
                  ? "h-10 bg-background px-3.5 font-semibold text-[#37352F] shadow-[0_-1px_0_rgba(0,0,0,0.06),1px_0_0_rgba(0,0,0,0.04),-1px_0_0_rgba(0,0,0,0.04)] dark:text-[#D4D4D4] dark:shadow-[0_-1px_0_rgba(255,255,255,0.06),1px_0_0_rgba(255,255,255,0.04),-1px_0_0_rgba(255,255,255,0.04)]"
                  : "h-9 px-3 font-medium text-[#787774] active:text-[#37352F] dark:text-[#9B9B9B]",
              )}
            >
              {item.active ? <item.icon size={14} className="shrink-0 text-primary" /> : null}
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Desktop: folds step by step while it runs short, as beside the side peek (useFoldingBar). */}
        <div ref={barRef} className="group/header hidden h-full w-full items-center gap-7 overflow-hidden md:flex data-[tight]:gap-4 data-[compact]:gap-3">
          {brandFor("group-data-[noname]/header:hidden")}
          <nav
            className="flex shrink-0 items-center gap-0.5 group-data-[compact]/header:gap-0 group-data-[scroll]/header:min-w-0 group-data-[scroll]/header:shrink group-data-[scroll]/header:overflow-x-auto group-data-[scroll]/header:[mask-image:linear-gradient(to_right,transparent,black_10px,black_calc(100%-10px),transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            aria-label="Portal"
          >
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                className={cn(
                  navLinkClass,
                  "shrink-0 whitespace-nowrap group-data-[compact]/header:px-1.5",
                  item.active ? navLinkActiveClass : navLinkIdleClass,
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-1.5 group-data-[compact]/header:gap-1">
            <SearchAction slug={workspace.slug} appearance="toolbar" variant="ghost" className={headerIconClass} />
            <ThemeToggle className={cn(headerIconClass, "group-data-[notheme]/header:hidden")} />
            {authActions}
          </div>
        </div>
      </Container>
      <SubdomainAuthModal
        open={isAuthOpen}
        onOpenChange={setAuthOpen}
        mode={authMode}
        onModeChange={setAuthMode}
        redirectTo={authRedirect}
      />
    </header>
  );
}
