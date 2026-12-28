import {
  FeedbackIcon,
  BoardIcon,
  VoteIcon,
  RoadmapIcon,
  ChangelogIcon,
  WidgetIcon,
  DashboardIcon,
  DocIcon,
  BookIcon,
  WrenchIcon,
  MemberIcon,
  CodeIcon,
  BoxIcon,
  CreditCardIcon,
  IntegrationIcon,
  ArticleIcon,
  EnvelopeIcon,
  ShieldIcon,
} from "@/components/global/icons";
import {
  MarketingContainer,
  marketingRailClass,
} from "@/components/layout/container";
import Link from "next/link";
import type { ComponentType } from "react";

import { cn } from "@featul/ui/lib/utils";
import {
  footerNavigationConfig,
  type FooterIconName,
  type FooterNavItem,
} from "@/config/footerNav";
import { StatusButton } from "@/components/home/status";
import FeatulLogoIcon from "@featul/ui/icons/featul-logo";
import { GitHubIcon } from "@featul/ui/icons/github";
import { PreferredSourceButton } from "@/components/preferred-source/button";
import { Wordmark } from "@/components/home/wordmark";

type FeatulIcon = ComponentType<{
  className?: string;
  size?: number;
  opacity?: number;
}>;

export const footerIcons: Record<FooterIconName, FeatulIcon> = {
  feedback: FeedbackIcon,
  requests: BoardIcon,
  voting: VoteIcon,
  roadmap: RoadmapIcon,
  changelog: ChangelogIcon,
  widget: WidgetIcon,
  dashboard: DashboardIcon,
  docs: DocIcon,
  definitions: BookIcon,
  tools: WrenchIcon,
  "use-cases": MemberIcon,
  "open-source": CodeIcon,
  start: BoxIcon,
  pricing: CreditCardIcon,
  integrations: IntegrationIcon,
  blog: ArticleIcon,
  demo: BoardIcon,
  contact: EnvelopeIcon,
  privacy: ShieldIcon,
  terms: ArticleIcon,
  gdpr: ShieldIcon,
};

const iconClassName = "size-4 shrink-0 text-neutral-600 dark:text-neutral-300";

function isExternalHref(item: FooterNavItem) {
  return (
    item.external === true ||
    item.href.startsWith("http://") ||
    item.href.startsWith("https://")
  );
}

function FooterLink({ item }: { item: FooterNavItem }) {
  const Icon = item.icon ? footerIcons[item.icon] : null;
  const external = isExternalHref(item);

  return (
    <Link
      href={item.href}
      {...(external
        ? { target: "_blank", rel: "noopener noreferrer" }
        : undefined)}
      className="group text-accent flex items-center gap-2.5 text-sm leading-5 transition-colors hover:text-primary"
    >
      {Icon ? <Icon aria-hidden className={iconClassName} size={16} /> : null}
      <span>{item.name}</span>
    </Link>
  );
}

export default function FooterSection() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden">
      <MarketingContainer className="relative z-30 pb-10 pt-16 md:pb-12 md:pt-20 lg:pt-24">
        <div className={cn(marketingRailClass, "bg-background")}>
          <div className="flex flex-col gap-12 lg:grid lg:grid-cols-[minmax(220px,0.9fr)_minmax(0,3.1fr)] lg:items-start lg:gap-x-16 xl:gap-x-20">
            <div className="max-w-sm">
              <Link
                href="/"
                aria-label="Go home"
                className="inline-flex items-center gap-2 text-foreground hover:text-primary"
              >
                <FeatulLogoIcon />
                <span className="font-heading text-base font-semibold tracking-tight">
                  Featul
                </span>
              </Link>
              <p className="text-accent mt-4 text-sm leading-6">
                Feedback, roadmaps, and changelogs. Hosted in the EU.
              </p>
              <div className="mt-5 flex items-center gap-4">
                {footerNavigationConfig.socials.map((social) => (
                  <Link
                    key={social.name}
                    href={social.href}
                    {...(social.href.startsWith("http")
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : undefined)}
                    aria-label={social.name}
                    className="group text-neutral-500 transition-colors hover:text-primary"
                  >
                    {social.icon === "github" ? (
                      <GitHubIcon
                        size={18}
                        className="text-neutral-600 dark:text-neutral-300"
                      />
                    ) : (
                      <EnvelopeIcon size={18} />
                    )}
                  </Link>
                ))}
                <StatusButton
                  label="Operational"
                  className="h-auto rounded-none border-0 bg-transparent px-0 py-0 text-sm text-accent hover:bg-transparent hover:text-foreground"
                />
              </div>
              <div className="mt-4">
                <PreferredSourceButton />
              </div>
            </div>

            <nav
              aria-label="Footer"
              className="grid grid-cols-2 gap-x-8 gap-y-12 sm:grid-cols-3 lg:gap-x-12 xl:gap-x-16"
            >
              {footerNavigationConfig.columns.map((column, columnIndex) => (
                <div key={columnIndex} className="flex flex-col gap-12">
                  {column.groups.map((group) => (
                    <div key={group.title} className="text-sm">
                      <span className="font-heading text-primary block text-xs font-semibold uppercase tracking-wider">
                        {group.title}
                      </span>
                      <div className="mt-5 space-y-3">
                        {group.items.map((item) => (
                          <FooterLink
                            key={`${group.title}-${item.href}`}
                            item={item}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </nav>
          </div>

          <p className="text-accent mt-16 text-center text-sm sm:mt-20">
            © {year} Featul
          </p>
        </div>
      </MarketingContainer>
      <Wordmark />
    </footer>
  );
}
