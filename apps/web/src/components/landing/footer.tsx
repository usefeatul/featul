import Link from "next/link";
import FeatulLogoIcon from "@featul/ui/icons/featul-logo";
import { GitHubIcon } from "@featul/ui/icons/github";
import { cn } from "@featul/ui/lib/utils";
import { footerIcons } from "@/components/home/footer";
import { StatusButton } from "@/components/home/status";
import { Wordmark } from "@/components/home/wordmark";
import { EnvelopeIcon } from "@/components/global/icons";
import { PreferredSourceButton } from "@/components/preferred-source/button";
import { footerNavigationConfig } from "@/config/footerNav";
import { Sand } from "./sand";
import { columnClass, focusRingClass } from "./shared";

const footerLinkClass = "group flex items-center gap-2.5 text-[15px] leading-5 text-[#E4EDFB] hover:text-white";

export function LandingFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative pb-10 pt-20 lg:pt-24">
      <Sand dunes="footer" tone="#17335F" size="max(100%, 1440px) 100%" />

      <div className={cn(columnClass, "flex flex-col gap-16")}>
        <div className="flex flex-col gap-12 lg:flex-row lg:justify-between">
          <div className="flex flex-col items-start gap-4 lg:w-80 lg:shrink-0">
            <Link href="/" aria-label="Featul home" className={cn("flex items-center gap-2.5 text-white", focusRingClass)}>
              <FeatulLogoIcon size={30} className="text-white" />
              <span className="font-[family-name:var(--font-bricolage)] text-[28px] font-bold leading-8">Featul</span>
            </Link>
            <p className="max-w-80 text-[15px] leading-6 text-[#9FB3D6]">
              Feedback boards, roadmap, changelog and help center in one calm workspace.
            </p>
            <PreferredSourceButton />
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-10 gap-y-12 sm:grid-cols-3 lg:gap-x-18">
            {footerNavigationConfig.columns.map((column, columnIndex) => (
              <div key={columnIndex} className="flex flex-col gap-12">
                {column.groups.map((group) => (
                  <div key={group.title} className="flex flex-col gap-3.5">
                    <span className="text-sm font-semibold text-[#FFD86B]">{group.title}</span>
                    {group.items.map((item) => {
                      const external = item.external || item.href.startsWith("http");
                      const Icon = item.icon ? footerIcons[item.icon] : null;
                      return (
                        <Link
                          key={`${group.title}-${item.href}`}
                          href={item.href}
                          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : undefined)}
                          className={cn(footerLinkClass, focusRingClass)}
                        >
                          {Icon ? (
                            <Icon aria-hidden size={16} className="size-4 shrink-0 text-[#8FA9D6]! group-hover:text-[#FFD86B]!" />
                          ) : null}
                          {item.name}
                        </Link>
                      );
                    })}
                  </div>
                ))}
              </div>
            ))}
          </nav>
        </div>

        <div className="flex flex-col gap-4 pt-7 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm text-[#9FB3D6]">© {year} Featul. Hosted in the EU.</span>
          <div className="flex flex-wrap items-center gap-6">
            <StatusButton
              label="Operational"
              className="h-auto rounded-none border-0 bg-transparent px-0 py-0 text-sm text-[#E4EDFB] hover:bg-transparent hover:text-white"
            />
            {footerNavigationConfig.socials.map((social) => (
              <Link
                key={social.name}
                href={social.href}
                {...(social.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : undefined)}
                className={cn("flex items-center gap-2 text-sm text-[#E4EDFB] hover:text-white", focusRingClass)}
              >
                {social.icon === "github" ? <GitHubIcon size={16} /> : <EnvelopeIcon size={16} className="text-white!" />}
                {social.name}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

/** Footer plus the scroll-revealed wordmark, for pages outside the landing page. */
export function SiteFooter() {
  return (
    <div className="relative bg-[#0B1E40] font-[family-name:var(--font-inter)]">
      <Sand grain="dark" />
      <LandingFooter />
      <Wordmark />
    </div>
  );
}
