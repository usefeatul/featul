import Image from "next/image";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { landingBands, type LandingBandKey } from "@/data/landing";
import { FolderTab, type TAB_COLORS } from "./folder-tab";
import { PhoneScene } from "./phone-scenes";
import { Sand } from "./sand";
import { columnClass, displayClass, focusRingClass } from "./shared";
import { TabIcon } from "./tab-icon";
import { vignettes } from "./vignettes";

type BandTheme = {
  tab: keyof typeof TAB_COLORS;
  /** Desktop offset of the tab from the left of the page, so the four tabs step across. */
  tabPosition: string;
  tabWidth: number;
  dune: string;
  section: string;
  heading: string;
  text: string;
  button: string;
  window: string;
  card: string;
  scene: string;
  screenshot: { width: number; height: number; className: string };
};

const fullShot = { width: 1760, height: 1320, className: "w-full" };

const themes: Record<LandingBandKey, BandTheme> = {
  feedback: {
    tab: "sky",
    tabPosition: "justify-start",
    tabWidth: 220,
    dune: "#98C7FA",
    section: "bg-[#BFDEFF] border-[#7FB0E8]",
    heading: "text-[#0B1E40]",
    text: "text-[#24406B]",
    button: "border-[#05122B] bg-[#0B1E40] [box-shadow:#FFFFFF38_0_1.5px_0_inset,#14376940_0_2px_3px,#14376973_0_10px_20px_-6px]",
    window: "[box-shadow:#7FB0E8_0_0_0_1.5px,#14376929_0_3px_8px,#1437696B_0_30px_60px_-12px]",
    card: "border-[#86B5EA] [box-shadow:#1437692E_0_1px_2px,#14376933_0_6px_14px_-4px,#1437696B_0_24px_40px_-14px]",
    scene: "border-[#CBE0FA] bg-[#EAF4FF]",
    // Cropped in from both sides to show the board larger.
    screenshot: { width: 1861, height: 1137, className: "w-[126.7%] max-w-none ml-[-13.35%]" },
  },
  roadmap: {
    tab: "apricot",
    tabPosition: "justify-start lg:justify-center",
    tabWidth: 180,
    dune: "#FFA870",
    section: "bg-[#FFC6A1] border-[#E2976A]",
    heading: "text-[#3A1705]",
    text: "text-[#5A2E14]",
    button: "border-[#200C02] bg-[#3A1705] [box-shadow:#FFFFFF38_0_1.5px_0_inset,#6E2D0A40_0_2px_3px,#6E2D0A73_0_10px_20px_-6px]",
    window: "[box-shadow:#E2976A_0_0_0_1.5px,#6E2D0A29_0_3px_8px,#6E2D0A66_0_30px_60px_-12px]",
    card: "border-[#E29E74] [box-shadow:#6E2D0A2E_0_1px_2px,#6E2D0A33_0_6px_14px_-4px,#6E2D0A66_0_24px_40px_-14px]",
    scene: "border-[#F8D3BC] bg-[#FFF1E7]",
    screenshot: fullShot,
  },
  changelog: {
    tab: "mint",
    tabPosition: "justify-start lg:justify-end",
    tabWidth: 192,
    dune: "#7FD8AD",
    section: "bg-[#ABE8CB] border-[#68BF97]",
    heading: "text-[#06301F]",
    text: "text-[#17503A]",
    button: "border-[#021C11] bg-[#06301F] [box-shadow:#FFFFFF38_0_1.5px_0_inset,#064B3040_0_2px_3px,#064B3073_0_10px_20px_-6px]",
    window: "[box-shadow:#68BF97_0_0_0_1.5px,#064B3029_0_3px_8px,#064B3066_0_30px_60px_-12px]",
    card: "border-[#71C29C] [box-shadow:#064B302E_0_1px_2px,#064B3033_0_6px_14px_-4px,#064B3066_0_24px_40px_-14px]",
    scene: "border-[#C4EAD6] bg-[#EAF9F1]",
    screenshot: fullShot,
  },
  help: {
    tab: "lilac",
    tabPosition: "justify-start",
    tabWidth: 200,
    dune: "#AE9BF4",
    section: "bg-[#CDC0FA] border-[#9A87DF]",
    heading: "text-[#1F1450]",
    text: "text-[#3B2F78]",
    button: "border-[#100833] bg-[#1F1450] [box-shadow:#FFFFFF38_0_1.5px_0_inset,#2D1E6E40_0_2px_3px,#2D1E6E73_0_10px_20px_-6px]",
    window: "[box-shadow:#9A87DF_0_0_0_1.5px,#2D1E6E29_0_3px_8px,#2D1E6E6B_0_30px_60px_-12px]",
    card: "border-[#9F8DE2] [box-shadow:#2D1E6E2E_0_1px_2px,#2D1E6E33_0_6px_14px_-4px,#2D1E6E6B_0_24px_40px_-14px]",
    scene: "border-[#DDD5FA] bg-[#F2EFFE]",
    screenshot: fullShot,
  },
};

/** One full-bleed coloured folder: heading, product window and three detail cards. */
export function LandingBand({ name }: { name: LandingBandKey }) {
  const band = landingBands[name];
  const theme = themes[name];
  const tabIcon = name;

  return (
    <section
      id={name}
      className={cn("relative scroll-mt-35 border-t-[1.5px] [box-shadow:#FFFFFF8C_0_1.5px_0_inset]", theme.section)}
    >
      <Sand grain="light" dunes="band" tone={theme.dune} size="max(100%, 1440px) 1560px" position="50% 100%" />

      {/* The tab sits on the section above */}
      <div className="pointer-events-none absolute inset-x-0 top-[-63.5px]">
        <div className={cn(columnClass, "flex", theme.tabPosition, theme.heading)}>
          <FolderTab color={theme.tab} width={theme.tabWidth} className="pointer-events-auto relative -mx-3.5 pb-1">
            <TabIcon name={tabIcon} />
            <span className="relative text-[17px] font-semibold">{band.tab}</span>
          </FolderTab>
        </div>
      </div>

      <div className={cn(columnClass, "flex flex-col gap-10 pt-14 lg:gap-14 lg:pt-20", name === "help" ? "pb-20 lg:pb-28" : "pb-28 lg:pb-37")}>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <h2 className={cn(displayClass, "text-5xl leading-none tracking-[-0.022em] sm:text-6xl lg:text-7xl lg:leading-18", theme.heading)}>
            {band.title[0]}
            <br />
            {band.title[1]}
          </h2>
          <div className="flex flex-col items-start gap-6 pb-1 lg:w-110 lg:shrink-0">
            <p className={cn("max-w-160 text-lg leading-7", theme.text)}>{band.description}</p>
            <Link
              href={band.href}
              className={cn(
                "inline-flex h-12.5 items-center gap-2.5 rounded-xl border-[1.5px] pl-5.5 pr-5 text-base font-semibold text-white transition-transform hover:-translate-y-px motion-reduce:transform-none",
                theme.button,
                focusRingClass,
              )}
            >
              {band.cta}
              <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>
        </div>

        <div className={cn("min-h-0 overflow-clip rounded-[14px] border-4 border-white/75 bg-white sm:rounded-[18px] sm:border-[5px] md:aspect-[1200/660]", theme.window)}>
          <PhoneScene name={name} label={band.screenshotAlt} className="md:hidden" />
          <Image
            src={`/landing/app-${name}.webp`}
            alt={band.screenshotAlt}
            width={theme.screenshot.width}
            height={theme.screenshot.height}
            sizes="(min-width: 1264px) 1200px, 100vw"
            className={cn("hidden h-auto md:block", theme.screenshot.className)}
          />
        </div>

        <ul className="relative grid gap-4.5 md:grid-cols-3 lg:-mt-9.5">
          {band.cards.map((card, index) => {
            const Scene = vignettes[name][index]!;
            return (
              <li key={card.title} className={cn("flex min-w-0 flex-col overflow-clip rounded-[18px] border-[1.5px] bg-white p-0.75", theme.card)}>
                <div aria-hidden className={cn("flex h-49 shrink-0 flex-col justify-center gap-2.5 rounded-[14px] border px-5 lg:px-7", theme.scene)}>
                  <Scene />
                </div>
                <div className="flex flex-col gap-2 px-6.25 pb-7.5 pt-6.5">
                  <h3 className={cn("text-xl font-semibold leading-6 tracking-[-0.01em]", theme.heading)}>{card.title}</h3>
                  <p className="text-base leading-6.25 text-[#4A5670]">{card.body}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
