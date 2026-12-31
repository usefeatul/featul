import { Bricolage_Grotesque } from "next/font/google";

/** The website's heading face. Not preloaded, as it only shows in a few places in the app. */
const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
  display: "swap",
  preload: false,
});

/** Bricolage, condensed and at its display optical size, as the website sets its big type. */
export const displayClass = `${bricolage.className} font-bold [font-variation-settings:'wdth'_85,'opsz'_96]`;
