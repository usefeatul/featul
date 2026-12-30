import {
  buildBottomNav,
  buildHelpNav,
  buildMiddleNav,
  buildSettingsNav,
  buildTopNav,
  workspaceBase,
} from "./nav";
import { RequestsIcon } from "@/components/global/icons";
import type { Searchable } from "@/utils/search/match";
import type { NavItem } from "@/types/nav";

/** A page the search window can jump to. */
export type PalettePage = Searchable & {
  id: string;
  href: string;
  icon: NavItem["icon"];
  external?: boolean;
};

/** Pages listed before anything is typed, in this order. */
export const PALETTE_HOME_IDS = [
  "requests",
  "roadmap",
  "changelog",
  "members",
  "help-articles",
  "help-search-gaps",
  "settings-domain",
  "settings-team",
];

const HELP_IDS: Record<string, { id: string; keywords: string }> = {
  Articles: { id: "help-articles", keywords: "help center docs" },
  Suggestions: { id: "help-suggestions", keywords: "ideas to write" },
  Feedback: { id: "help-feedback", keywords: "article ratings" },
  "Search gaps": { id: "help-search-gaps", keywords: "missing articles" },
  "Broken links": { id: "help-broken-links", keywords: "dead 404" },
};

const SETTINGS_KEYWORDS: Record<string, string> = {
  account: "profile password security",
  branding: "logo colors theme",
  team: "invite roles people",
  feedback: "boards tags",
  changelog: "updates releases",
  help: "articles docs",
  board: "public portal",
  billing: "plan subscription invoices upgrade",
  domain: "custom url dns",
  integrations: "connect apps",
  developers: "api mcp",
  data: "import export csv",
  workspace: "general name",
};

/** Cards inside a settings page that are worth finding by name. */
const SETTINGS_PARTS: Record<string, { label: string; keywords?: string }[]> = {
  account: [
    { label: "Appearance", keywords: "dark light mode theme" },
    { label: "Passkeys", keywords: "sign in login" },
  ],
  feedback: [
    { label: "Tags", keywords: "labels" },
    { label: "Roadmap visibility", keywords: "public private" },
  ],
  board: [
    { label: "Boards", keywords: "create board" },
    { label: "Anonymous posting", keywords: "guests" },
    { label: "Comments", keywords: "allow replies" },
  ],
  changelog: [
    { label: "Changelog tags" },
    { label: "RSS feed", keywords: "subscribe" },
  ],
  domain: [{ label: "DNS records", keywords: "domain cname txt verify" }],
  integrations: [
    { label: "Slack" },
    { label: "Discord" },
    { label: "GitHub", keywords: "issues sync" },
  ],
  developers: [{ label: "API keys", keywords: "token secret" }],
  data: [{ label: "Import feedback" }, { label: "Export data", keywords: "download" }],
  workspace: [
    { label: "Timezone", keywords: "time zone" },
    { label: "Signing secret", keywords: "sso identify" },
    { label: "Delete workspace", keywords: "danger zone remove" },
  ],
};

export function buildPalettePages({
  slug,
  customDomain,
  helpVisible,
}: {
  slug: string;
  customDomain?: string | null;
  helpVisible: boolean;
}): PalettePage[] {
  const middle = buildMiddleNav(slug, customDomain).filter(
    (item) => item.label !== "Settings",
  );
  const middleIds: Record<string, { id: string; keywords: string; section?: string }> = {
    Roadmap: { id: "roadmap", keywords: "plan" },
    Changelog: { id: "changelog", keywords: "updates releases" },
    Members: { id: "members", keywords: "people users" },
    "My Board": { id: "public-board", keywords: "public portal", section: "Public" },
  };

  const settings = buildSettingsNav(slug).flatMap((item) => {
    const value = item.href.split("/").pop() ?? "";
    const page: PalettePage = {
      id: `settings-${value}`,
      label: item.label,
      section: "Settings",
      href: item.href,
      icon: item.icon,
      keywords: SETTINGS_KEYWORDS[value],
    };
    const parts: PalettePage[] = (SETTINGS_PARTS[value] ?? []).map((part) => ({
      ...part,
      id: `settings-${value}-${part.label}`,
      section: `Settings › ${item.label}`,
      href: item.href,
      icon: item.icon,
    }));
    return [page, ...parts];
  });

  return [
    {
      id: "requests",
      label: "Requests",
      href: workspaceBase(slug),
      icon: RequestsIcon,
      keywords: "all feedback posts inbox home",
    },
    ...buildTopNav(slug).map((item) => ({
      id: `status-${item.label.toLowerCase()}`,
      label: item.label,
      section: "Requests",
      href: item.href,
      icon: item.icon,
      keywords: "status",
    })),
    ...middle.map((item) => ({
      ...middleIds[item.label],
      id: middleIds[item.label]?.id ?? item.label,
      label: item.label,
      href: item.href,
      icon: item.icon,
      external: item.external,
    })),
    ...(helpVisible
      ? buildHelpNav(slug).map((item) => ({
          ...HELP_IDS[item.label],
          id: HELP_IDS[item.label]?.id ?? item.label,
          label: item.label,
          section: "Help Center",
          href: item.href,
          icon: item.icon,
        }))
      : []),
    ...settings,
    ...buildBottomNav().map((item) => ({
      id: "docs",
      label: item.label,
      href: item.href,
      icon: item.icon,
      external: item.external,
      keywords: "documentation help support",
    })),
  ];
}
