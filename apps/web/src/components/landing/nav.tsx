import Link from "next/link";
import FeatulLogoIcon from "@featul/ui/icons/featul-logo";
import { cn } from "@featul/ui/lib/utils";
import { APP_URL, AUTH_SIGN_IN_URL, LIVE_DEMO_URL } from "@/config/auth";
import { DOCS_HOME_HREF } from "@/config/docsNav";
import { MobileMenu } from "./mobile-menu";
import { Sand } from "./sand";
import { focusRingClass, yellowButtonClass } from "./shared";

const links = [
  { name: "Product", href: "/#feedback" },
  { name: "Blog", href: "/blog" },
  { name: "Integrations", href: "/integrations" },
  { name: "Pricing", href: "/pricing" },
  { name: "Docs", href: DOCS_HOME_HREF },
  { name: "Changelog", href: `${LIVE_DEMO_URL}/changelog` },
];

export function LandingNav() {
  return (
    <header className="sticky top-0 z-50 bg-[#0B1E40]">
      <Sand grain="dark" />
      <div className="relative mx-auto flex h-19 w-full max-w-[1096px] items-center justify-between px-5 sm:px-8">
        <Link
          href="/"
          aria-label="Featul home"
          className={cn("flex items-center gap-2.5 text-white", focusRingClass)}
        >
          <FeatulLogoIcon size={28} className="text-white" />
          <span className="font-[family-name:var(--font-bricolage)] text-2xl font-bold tracking-tight">
            Featul
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden gap-7 lg:flex">
          {links.map((link) => (
            <Link
              key={link.name}
              href={link.href}
              className={cn("text-[15px] font-medium text-[#C8D6EE] hover:text-white", focusRingClass)}
            >
              {link.name}
            </Link>
          ))}
        </nav>

        <div className="flex items-center justify-end gap-5">
          <Link
            href={AUTH_SIGN_IN_URL}
            className={cn("hidden text-[15px] font-medium text-white sm:block", focusRingClass)}
          >
            Sign in
          </Link>
          <Link
            href={APP_URL}
            data-sln-event="cta: start for free clicked"
            className={cn(yellowButtonClass, "hidden h-10 rounded-[10px] px-4.5 text-[15px] sm:inline-flex", focusRingClass)}
          >
            Start free
          </Link>
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
