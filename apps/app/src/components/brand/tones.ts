/** The website's colourways. They look the same in light and dark mode. */
export type Tone = {
  fill: string;
  line: string;
  /** Colour of the dune rings on a panel of this colour. */
  dune: string;
  /** Opacity of the white shine just inside the top edge. */
  shine: number;
  grain: "light" | "mid";
  ink: string;
  sub: string;
};

export const TONES = {
  blue: { fill: "#2F7BD8", line: "#79B3F7", dune: "#5AA2EE", shine: 0.22, grain: "mid", ink: "#FFFFFF", sub: "#EAF3FF" },
  sky: { fill: "#BFDEFF", line: "#7FB0E8", dune: "#98C7FA", shine: 0.7, grain: "light", ink: "#0B1E40", sub: "#27406E" },
  apricot: { fill: "#FFC6A1", line: "#E2976A", dune: "#FFA870", shine: 0.55, grain: "light", ink: "#3A1705", sub: "#5A2E14" },
  mint: { fill: "#ABE8CB", line: "#68BF97", dune: "#7FD8AD", shine: 0.55, grain: "light", ink: "#06301F", sub: "#17503A" },
  lilac: { fill: "#CDC0FA", line: "#9A87DF", dune: "#AE9BF4", shine: 0.55, grain: "light", ink: "#1F1450", sub: "#3B2F78" },
  yellow: { fill: "#FFD86B", line: "#D4A526", dune: "#F5C444", shine: 0.55, grain: "light", ink: "#2A1D00", sub: "#4A3A06" },
  cream: { fill: "#F9F6EE", line: "#DDD3BC", dune: "#EBE3D0", shine: 0.9, grain: "light", ink: "#0B1E40", sub: "#4A5670" },
} satisfies Record<string, Tone>;

export type ToneName = keyof typeof TONES;
