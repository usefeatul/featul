export type SettingsSection = {
  value: string;
  label: string;
  desc: string;
  group: "Personal" | "Workspace" | "Product" | "Connections";
};

export const SECTIONS: SettingsSection[] = [
  {
    value: "account",
    group: "Personal",
    label: "Account",
    desc: "Manage your profile and security",
  },
  {
    value: "appearance",
    group: "Personal",
    label: "Appearance",
    desc: "Light, dark or your device's setting",
  },
  {
    value: "branding",
    group: "Workspace",
    label: "Branding",
    desc: "Customize logo and identity",
  },
  {
    value: "team",
    group: "Workspace",
    label: "Team",
    desc: "Manage members and roles",
  },
  {
    value: "feedback",
    group: "Product",
    label: "Feedback",
    desc: "Configure boards and feedback",
  },
  {
    value: "changelog",
    group: "Product",
    label: "Changelog",
    desc: "Manage product updates",
  },
  {
    value: "help",
    group: "Product",
    label: "Help Center",
    desc: "Visibility, drafting and plan features",
  },
  {
    value: "board",
    group: "Product",
    label: "Board Settings",
    desc: "Configure board settings",
  },
  {
    value: "billing",
    group: "Workspace",
    label: "Billing",
    desc: "Subscriptions and invoices",
  },
  {
    value: "domain",
    group: "Workspace",
    label: "Domain",
    desc: "Custom domain settings",
  },
  {
    value: "integrations",
    group: "Connections",
    label: "Integrations",
    desc: "Connect external tools",
  },
  {
    value: "developers",
    group: "Connections",
    label: "Developers",
    desc: "API keys for the REST API and MCP server",
  },
  {
    value: "data",
    group: "Connections",
    label: "Data",
    desc: "Bring feedback in, or take a copy out",
  },
  {
    value: "workspace",
    group: "Workspace",
    label: "Workspace",
    desc: "Manage workspace settings",
  },
];

/** Workspace settings nav metadata. Unknown keys fall back to branding. */
export function getSectionMeta(v: string) {
  const found = SECTIONS.find((s) => s.value === v);
  return (
    found || {
      value: "branding",
      group: "Workspace",
      label: "Settings",
      desc: "View and manage your workspace settings.",
    }
  );
}

export const WORKSPACE_TITLES: Record<string, string> = {
  roadmap: "Roadmap",
  changelog: "Changelog",
  help: "Help Center",
  settings: "Settings",
  system: "System",
  requests: "Requests",
  account: "Account",
  members: "Members",
};
