import type { TAB_COLORS } from "./folder-tab";

/** A folder colourway: the card, its dunes and the text that sits on it. */
export type Tone = {
  tab: keyof typeof TAB_COLORS;
  panel: string;
  line: string;
  dune: string;
  grain: "light" | "mid";
  ink: string;
  sub: string;
};

export const tones = {
  blue: { tab: "blue", panel: "#2F7BD8", line: "#79B3F7", dune: "#569EEC", grain: "mid", ink: "#FFFFFF", sub: "#EAF3FF" },
  sky: { tab: "sky", panel: "#BFDEFF", line: "#7FB0E8", dune: "#98C7FA", grain: "light", ink: "#0B1E40", sub: "#27406E" },
  apricot: { tab: "apricot", panel: "#FFC6A1", line: "#E2976A", dune: "#FFA870", grain: "light", ink: "#3A1705", sub: "#5A2E14" },
  mint: { tab: "mint", panel: "#ABE8CB", line: "#68BF97", dune: "#7FD8AD", grain: "light", ink: "#06301F", sub: "#17503A" },
  lilac: { tab: "lilac", panel: "#CDC0FA", line: "#9A87DF", dune: "#AE9BF4", grain: "light", ink: "#1F1450", sub: "#3B2F78" },
  yellow: { tab: "yellow", panel: "#FFD86B", line: "#D4A526", dune: "#F5C444", grain: "light", ink: "#2A1D00", sub: "#4A3A06" },
} satisfies Record<string, Tone>;

export type ToneName = keyof typeof tones;

/** Which colour and tab label each top-level route gets, so a section looks the same everywhere. */
const sections: Record<string, { tone: ToneName; label: string }> = {
  alternatives: { tone: "lilac", label: "Alternatives" },
  blog: { tone: "apricot", label: "Blog" },
  definitions: { tone: "sky", label: "Definitions" },
  gdpr: { tone: "sky", label: "Legal" },
  integrations: { tone: "blue", label: "Integrations" },
  pricing: { tone: "yellow", label: "Pricing" },
  privacy: { tone: "sky", label: "Legal" },
  search: { tone: "blue", label: "Search" },
  terms: { tone: "sky", label: "Legal" },
  tools: { tone: "mint", label: "Free tools" },
  "use-cases": { tone: "yellow", label: "Use cases" },
};

export function sectionForPath(pathname: string) {
  return sections[pathname.split("/")[1] ?? ""] ?? { tone: "blue" as ToneName, label: "Featul" };
}
