import Image from "next/image";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { landingBands, type LandingBandKey } from "@/data/landing";
import { PhoneScene } from "./phone-scenes";
import { Plate, printClass, printStyle } from "./print";
import { Sand } from "./sand";
import {
  displayClass,
  focusRingClass,
  frameColumnClass,
  sectionColumnClass,
  tabColumnClass,
} from "./shared";
import { SquareTab, type SquareTabTone } from "./square-tab";
import type { ToneName } from "./tones";
import { vignettes } from "./vignettes";

type BandTheme = {
  tab: SquareTabTone;
  /** One word on the tab. */
  word: string;
  /** Which of the hero's five columns the tab sits over, so the tabs step across the page. */
  column: 0 | 1 | 2 | 3;
  dune: string;
  section: string;
  heading: string;
  text: string;
  /** The window's outline and the drop shadow of window and cards. */
  line: string;
  drop: string;
  /** Colours of the three prints. */
  plates: [PlateTone, PlateTone, PlateTone];
  screenshot: { width: number; height: number; className: string };
};

type PlateTone = Exclude<ToneName, "blue">;

const fullShot = { width: 1760, height: 1320, className: "w-full" };

const themes: Record<LandingBandKey, BandTheme> = {
  feedback: {
    tab: "sky",
    word: "Feedback",
    column: 0,
    dune: "#98C7FA",
    section: "bg-[#BFDEFF] border-[#7FB0E8]",
    heading: "text-[#0B1E40]",
    text: "text-[#24406B]",
    line: "#7FB0E8",
    drop: "#1437696B",
    plates: ["apricot", "mint", "lilac"],
    // Cropped in from both sides to show the board larger.
    screenshot: { width: 1861, height: 1137, className: "w-[126.7%] max-w-none ml-[-13.35%]" },
  },
  roadmap: {
    tab: "apricot",
    word: "Roadmap",
    column: 1,
    dune: "#FFA870",
    section: "bg-[#FFC6A1] border-[#E2976A]",
    heading: "text-[#3A1705]",
    text: "text-[#5A2E14]",
    line: "#E2976A",
    drop: "#6E2D0A66",
    plates: ["sky", "mint", "yellow"],
    screenshot: fullShot,
  },
  changelog: {
    tab: "mint",
    word: "Changelog",
    column: 2,
    dune: "#7FD8AD",
    section: "bg-[#ABE8CB] border-[#68BF97]",
    heading: "text-[#06301F]",
    text: "text-[#17503A]",
    line: "#68BF97",
    drop: "#064B3066",
    plates: ["apricot", "lilac", "yellow"],
    screenshot: fullShot,
  },
  help: {
    tab: "lilac",
    word: "Help",
    column: 3,
    dune: "#AE9BF4",
    section: "bg-[#CDC0FA] border-[#9A87DF]",
    heading: "text-[#1F1450]",
    text: "text-[#3B2F78]",
    line: "#9A87DF",
    drop: "#2D1E6E6B",
    plates: ["sky", "apricot", "mint"],
    screenshot: fullShot,
  },
};

/** One full-bleed coloured section: heading, product window and three framed prints. */
export function LandingBand({ name }: { name: LandingBandKey }) {
  const band = landingBands[name];
  const theme = themes[name];

  return (
    <section
      id={name}
      className={cn("relative scroll-mt-35 border-t-[1.5px] [box-shadow:#FFFFFF8C_0_1.5px_0_inset]", theme.section)}
    >
      <Sand grain="light" dunes="band" tone={theme.dune} size="max(100%, 1440px) 1560px" position="50% 100%" />

      {/* The tab rises into the section above, over one of the hero's columns */}
      <div className="pointer-events-none absolute inset-x-0 top-[-52px]">
        <div className={frameColumnClass}>
          <SquareTab tone={theme.tab} className={cn("pointer-events-auto w-fit", tabColumnClass[theme.column])}>
            {theme.word}
          </SquareTab>
        </div>
      </div>

      <div className={cn(sectionColumnClass, "flex flex-col gap-10 pb-28 pt-20 lg:gap-14 lg:pt-24")}>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <h2 className={cn(displayClass, "text-5xl leading-none tracking-[-0.025em] sm:text-6xl lg:text-7xl lg:leading-18", theme.heading)}>
            {band.title[0]}
            <br />
            {band.title[1]}
          </h2>
          <div className="flex flex-col items-start gap-5 pb-1 lg:w-100 lg:shrink-0">
            <p className={cn("max-w-160 text-lg leading-7", theme.text)}>{band.description}</p>
            <Link
              href={band.href}
              className={cn(
                "group inline-flex items-center gap-1.5 rounded-sm text-[17px] font-semibold underline decoration-[1.5px] underline-offset-[5px]",
                theme.heading,
                focusRingClass,
              )}
            >
              {band.cta}
              <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" className="transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none">
                <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>
        </div>

        <div
          className="min-h-0 overflow-clip rounded-xl border-[1.5px] border-white bg-white md:h-[clamp(320px,44vw,480px)] md:rounded-b-none"
          style={{ boxShadow: `${theme.line} 0 0 0 1px, ${theme.drop} 0 30px 60px -24px` }}
        >
          <PhoneScene name={name} label={band.screenshotAlt} className="md:hidden" />
          <Image
            src={`/landing/app-${name}.webp`}
            alt={band.screenshotAlt}
            width={theme.screenshot.width}
            height={theme.screenshot.height}
            sizes="(min-width: 1154px) 1090px, 100vw"
            className={cn("hidden h-auto md:block", theme.screenshot.className)}
          />
        </div>

        <ul className="relative grid gap-6 md:grid-cols-3 md:gap-4 lg:gap-6">
          {band.cards.map((card, index) => {
            const Scene = vignettes[name][index]!;
            return (
              <li key={card.title} className={cn(printClass, "flex min-w-0 flex-col p-3.5")} style={printStyle(`${theme.line}8C`, theme.drop)}>
                <Plate tone={theme.plates[index]!} className="flex h-44 shrink-0 flex-col justify-center gap-2.5 px-5 lg:px-6">
                  <div aria-hidden className="relative flex flex-col justify-center gap-2.5">
                    <Scene />
                  </div>
                </Plate>
                <div className="flex flex-col gap-2 px-2.5 pb-3 pt-5.5">
                  <h3 className="text-[19px] font-semibold leading-6 tracking-[-0.01em] text-[#0B1E40]">{card.title}</h3>
                  <p className="text-base leading-6.25 text-[#5B6477]">{card.body}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
