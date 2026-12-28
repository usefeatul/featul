"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@featul/ui/lib/utils";
import { APP_URL } from "@/config/auth";
import { landingHero } from "@/data/landing";
import { ClaudeScene } from "./claude-scene";
import { FolderTab, type TAB_COLORS } from "./folder-tab";
import { PhoneScene } from "./phone-scenes";
import { Sand } from "./sand";
import { displayClass, focusRingClass, wideColumnClass } from "./shared";
import { TabIcon, type TabIconName } from "./tab-icon";

type SceneKey = "feedback" | "roadmap" | "changelog" | "help" | "claude";

type Scene = {
  key: SceneKey;
  label: string;
  /** Tab label on small screens, where all five have to fit. */
  short: string;
  icon: TabIconName;
  tab: keyof typeof TAB_COLORS;
  tabText: string;
  /** The folder itself. */
  panel: string;
  line: string;
  dune: string;
  grain: "light" | "mid";
  /** The pocket flap in front of it. */
  flap: string;
  flapDune: string;
  flapLine: string;
  /** Headline and body colour on the flap. */
  ink: string;
  sub: string;
  image?: { src: string; width: number; height: number; alt: string };
};

const scenes: Scene[] = [
  {
    key: "feedback",
    label: "Feedback boards",
    short: "Boards",
    icon: "feedback",
    tab: "blue",
    tabText: "text-white",
    panel: "#2F7BD8",
    line: "#79B3F7",
    dune: "#569EEC",
    grain: "mid",
    flap: "#BFDEFF",
    flapDune: "#98C7FA",
    flapLine: "#6FA6E6",
    ink: "#0B1E40",
    sub: "#27406E",
    image: { src: "/landing/app-hero.webp", width: 1760, height: 1100, alt: "The Featul requests inbox with statuses, votes and comments" },
  },
  {
    key: "roadmap",
    label: "Roadmap",
    short: "Roadmap",
    icon: "roadmap",
    tab: "apricot",
    tabText: "text-[#3A1705]",
    panel: "#FFC6A1",
    line: "#E2976A",
    dune: "#FFA870",
    grain: "light",
    flap: "#FFE6D6",
    flapDune: "#FFD0B2",
    flapLine: "#E2976A",
    ink: "#3A1705",
    sub: "#5A2E14",
    image: { src: "/landing/app-roadmap.webp", width: 1760, height: 1320, alt: "The Featul roadmap with Pending, Review and Planned columns" },
  },
  {
    key: "changelog",
    label: "Changelog",
    short: "Changelog",
    icon: "changelog",
    tab: "mint",
    tabText: "text-[#06301F]",
    panel: "#ABE8CB",
    line: "#68BF97",
    dune: "#7FD8AD",
    grain: "light",
    flap: "#DEF6EA",
    flapDune: "#BFEBD6",
    flapLine: "#68BF97",
    ink: "#06301F",
    sub: "#17503A",
    image: { src: "/landing/app-changelog.webp", width: 1760, height: 1320, alt: "Writing a changelog entry in the Featul editor" },
  },
  {
    key: "help",
    label: "Help center",
    short: "Help",
    icon: "help",
    tab: "lilac",
    tabText: "text-[#1F1450]",
    panel: "#CDC0FA",
    line: "#9A87DF",
    dune: "#AE9BF4",
    grain: "light",
    flap: "#EAE5FD",
    flapDune: "#D5CBFB",
    flapLine: "#9A87DF",
    ink: "#1F1450",
    sub: "#3B2F78",
    image: { src: "/landing/app-help.webp", width: 1760, height: 1320, alt: "A Featul help center article about setting up a custom domain" },
  },
  {
    key: "claude",
    label: "Works with Claude",
    short: "Claude",
    icon: "spark",
    tab: "yellow",
    tabText: "text-[#2A1D00]",
    panel: "#FFD86B",
    line: "#D4A526",
    dune: "#F5C444",
    grain: "light",
    flap: "#FFF1C7",
    flapDune: "#FFE69C",
    flapLine: "#D4A526",
    ink: "#2A1D00",
    sub: "#4A3A06",
  },
];

const BURST_MS = 750;
const PARTICLE_MS = 900;
/** The copy waits for the burst to get going, then arrives one piece at a time. */
const REVEAL = { delay: 280, stagger: 110, duration: 550 };

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Burst = { x: number; y: number; particleX: number; particleY: number; id: number };

/**
 * The folder with the product peeking out of its pocket. Each tab bursts the folder into its own
 * colour and screenshot.
 */
export function LandingHero() {
  const [active, setActive] = useState<SceneKey>("feedback");
  const [previous, setPrevious] = useState<SceneKey | null>(null);
  const [burst, setBurst] = useState<Burst | null>(null);
  const columnRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  /** Counts tab changes, so the headline and buttons can make their entrance again. */
  const [reveal, setReveal] = useState(0);

  const scene = scenes.find((item) => item.key === active)!;

  // Fetch the other screenshots ahead of time so a burst never reveals an empty window.
  useEffect(() => {
    // Phones draw their own scenes, so they never need the screenshots.
    if (!window.matchMedia("(min-width: 768px)").matches) return;
    const timer = window.setTimeout(() => {
      for (const item of scenes) {
        if (item.image) new window.Image().src = item.image.src;
      }
    }, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  useLayoutEffect(() => {
    if (!reveal) return;
    const pieces = Array.from(copyRef.current?.querySelectorAll<HTMLElement>("h1, p, a") ?? []);
    const animations = pieces.map((piece, index) =>
      piece.animate(
        [
          { opacity: 0, transform: "translateY(26px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        {
          duration: REVEAL.duration,
          delay: REVEAL.delay + index * REVEAL.stagger,
          easing: "cubic-bezier(0.2, 0.7, 0.2, 1)",
          fill: "backwards",
        },
      ),
    );
    return () => animations.forEach((animation) => animation.cancel());
  }, [reveal]);

  /** Bursts the folder into the chosen colour and screenshot. The page stays where it is. */
  function choose(event: MouseEvent<HTMLButtonElement>, key: SceneKey) {
    if (key === active) return;
    if (!prefersReducedMotion()) {
      const tab = event.currentTarget.getBoundingClientRect();
      const panel = panelRef.current!.getBoundingClientRect();
      const column = columnRef.current!.getBoundingClientRect();
      setPrevious(active);
      setReveal((count) => count + 1);
      setBurst({
        x: tab.left + tab.width / 2 - panel.left,
        y: tab.bottom - panel.top,
        particleX: tab.left + tab.width / 2 - column.left,
        particleY: tab.top + tab.height / 2 - column.top,
        id: Date.now(),
      });
    }
    setActive(key);
  }

  const layers = previous ? [previous, active] : [active];

  return (
    <section className="relative pt-3 lg:pb-6">
      <div ref={columnRef} className={wideColumnClass}>
        <div role="group" aria-label="Product areas" className="relative flex h-13 items-end gap-0.5 px-2 md:gap-1 md:px-6 xl:h-16.5 xl:gap-2 xl:px-0 xl:pl-12">
          {scenes.map((item) => {
            const selected = item.key === active;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={selected}
                aria-label={item.label}
                onClick={(event) => choose(event, item.key)}
                className={cn(
                  "group relative min-w-0 flex-auto cursor-pointer rounded-t-xl focus-visible:-outline-offset-2 xl:flex xl:w-59 xl:flex-none xl:justify-center",
                  selected && "z-10",
                  focusRingClass,
                  item.tabText,
                )}
              >
                {/* Folder tabs on wide screens */}
                <span className={cn("hidden xl:block", selected ? "-mb-1" : "-mb-2 transition-transform group-hover:-translate-y-1 motion-reduce:transform-none")}>
                  <FolderTab
                    color={item.tab}
                    width={selected ? 240 : 236}
                    height={selected ? 62 : 60}
                    flare={selected ? 14 : 0}
                    className={cn("relative", !selected && "pb-2")}
                  >
                    <TabIcon name={item.icon} />
                    <span className="relative text-base font-semibold">{item.label}</span>
                  </FolderTab>
                </span>
                {/* Below that, five narrower folder tabs share the width. The labels sit on one
                    line: the raised tab has less bottom padding, to make up for its smaller overlap. */}
                <span
                  className={cn(
                    "relative flex h-13 items-end justify-center gap-1.5 whitespace-nowrap px-1 text-xs font-semibold leading-[18px] min-[360px]:text-[13px] md:text-sm xl:hidden",
                    selected ? "-mb-0.5 pb-4" : "-mb-2 pb-[22px]",
                  )}
                >
                  <PhoneTabShape fill={item.panel} line={item.line} />
                  {/* Phones only have room for the open tab's icon. */}
                  <span className={cn("relative mb-px flex [&>svg]:size-4", selected ? "max-[359px]:hidden" : "max-[479px]:hidden")}>
                    <TabIcon name={item.icon} />
                  </span>
                  <span className="relative lg:hidden">{item.short}</span>
                  <span className="relative hidden lg:inline">{item.label}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div
          ref={panelRef}
          className="relative flex flex-col overflow-clip rounded-[18px] border-[1.5px] transition-colors duration-500 md:rounded-[28px] [box-shadow:#FFFFFF38_0_0_0_1.5px_inset,#030A1C73_0_24px_60px] lg:block lg:h-[clamp(700px,calc(100svh-220px),1100px)]"
          style={{ borderColor: scene.line, backgroundColor: scene.panel }}
        >
          {layers.map((key) => (
            <Backdrop
              key={key}
              scene={scenes.find((item) => item.key === key)!}
              burst={previous && key === active ? burst : null}
              onBurstEnd={() => setPrevious(null)}
            />
          ))}

          <div className="relative order-1 lg:absolute lg:inset-x-0 lg:bottom-0 lg:h-100">
            <div
              ref={copyRef}
              className={cn(
                "relative flex flex-col items-center gap-5 px-4 py-8 text-center transition-colors md:px-5 md:py-10 duration-500 lg:px-6 lg:pb-0 lg:pt-22",
                active === "feedback" ? "text-white lg:text-[var(--ink)]" : "text-[var(--ink)]",
              )}
              style={{ "--ink": scene.ink, "--sub": scene.sub } as CSSProperties}
            >
              <h1 className={cn(displayClass, "text-balance text-[36px] leading-[1.05] tracking-[-0.02em] sm:text-6xl lg:text-[clamp(48px,5vw,72px)] lg:leading-[78px]")}>
                {landingHero.title}
              </h1>
              <p
                className={cn(
                  "max-w-160 text-pretty text-[17px] leading-7 lg:text-[19px] lg:leading-7.5",
                  active === "feedback" ? "text-[#EAF3FF] lg:text-[var(--sub)]" : "text-[var(--sub)]",
                )}
              >
                {landingHero.description}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <HeroButton
                  href={APP_URL}
                  event="cta: start for free clicked"
                  className="text-white transition-[background-color,transform] duration-500 [box-shadow:#FFFFFF38_0_1px_0_inset,#05193C_0_0_0_1.5px,#05193C59_0_10px_24px]"
                  style={{ backgroundColor: scene.ink }}
                >
                  {landingHero.primary}
                </HeroButton>
                <HeroButton
                  href={landingHero.secondaryHref}
                  event="cta: live demo clicked"
                  className="bg-white transition-transform"
                  style={{ color: scene.ink, boxShadow: `#FFFFFF 0 1px 0 inset, ${scene.flapLine} 0 0 0 1.5px, #05193C33 0 10px 24px` }}
                >
                  {landingHero.secondary}
                </HeroButton>
              </div>
            </div>
          </div>

          {/* Below the large breakpoint the product sits under the copy instead */}
          <div
            key={active}
            className={cn(
              "relative order-2 mx-3 overflow-clip rounded-t-[18px] bg-[#F4F4F4] animate-in fade-in zoom-in-95 duration-500 motion-reduce:animate-none md:mx-4 lg:hidden",
              // Screenshots are cropped; the drawn scenes are as tall as they need to be.
              scene.image ? "md:h-100" : "mb-3 rounded-b-[18px] md:mb-4",
            )}
          >
            {scene.image && scene.key !== "claude" ? (
              <>
                <PhoneScene name={scene.key} label={scene.image.alt} className="md:hidden" />
                <div className="hidden h-full md:block">
                  <SceneWindow scene={scene} />
                </div>
              </>
            ) : (
              <SceneWindow scene={scene} />
            )}
          </div>
        </div>

        {/* Sheets stacked under the folder, one per section below */}
        <div aria-hidden className="relative flex flex-col items-center">
          <div className="h-3.5 w-[96.3%] rounded-b-[20px] border-x-[1.5px] border-b-[1.5px] border-[#E2976A] bg-[#FFC6A1]" />
          <div className="h-3.5 w-[92.7%] rounded-b-[20px] border-x-[1.5px] border-b-[1.5px] border-[#68BF97] bg-[#ABE8CB]" />
          <div className="h-3.5 w-[89%] rounded-b-[20px] border-x-[1.5px] border-b-[1.5px] border-[#9A87DF] bg-[#CDC0FA]" />
        </div>

        {burst ? <Particles key={burst.id} burst={burst} color={scene.panel} onDone={() => setBurst(null)} /> : null}
      </div>
    </section>
  );
}

/** A folder tab that stretches to whatever width it is given. */
function PhoneTabShape({ fill, line }: { fill: string; line: string }) {
  const path = "M0 48L5 11C6 4 10 1 17 1H53C62 1 65.5 5 67 13L72 48";
  return (
    <svg aria-hidden viewBox="0 0 72 48" preserveAspectRatio="none" className="absolute inset-0 size-full">
      <path d={`${path}Z`} fill={fill} />
      <path d={path} fill="none" stroke={line} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function SceneWindow({ scene, priority }: { scene: Scene; priority?: boolean }) {
  if (!scene.image) return <ClaudeScene />;
  return (
    <Image
      src={scene.image.src}
      alt={scene.image.alt}
      width={scene.image.width}
      height={scene.image.height}
      priority={priority}
      // Already compressed, and the burst relies on the same URL being preloaded.
      unoptimized
      className="h-full w-full object-cover object-left-top lg:h-auto"
    />
  );
}

/** Everything behind the copy on large screens: colour, app window and pocket flap. */
function Backdrop({
  scene,
  burst,
  onBurstEnd,
}: {
  scene: Scene;
  burst: Burst | null;
  onBurstEnd: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const done = useRef(onBurstEnd);
  done.current = onBurstEnd;

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || !burst) return;
    const radius = Math.hypot(
      Math.max(burst.x, node.offsetWidth - burst.x),
      Math.max(burst.y, node.offsetHeight - burst.y),
    );
    const animation = node.animate(
      [
        { clipPath: `circle(0px at ${burst.x}px ${burst.y}px)` },
        { clipPath: `circle(${radius}px at ${burst.x}px ${burst.y}px)` },
      ],
      { duration: BURST_MS, easing: "cubic-bezier(0.65, 0, 0.25, 1)", fill: "backwards" },
    );
    animation.onfinish = () => done.current();
    return () => animation.cancel();
  }, [burst]);

  return (
    <div ref={ref} className="absolute inset-0" style={{ backgroundColor: scene.panel }}>
      <Sand grain={scene.grain} dunes="panel" tone={scene.dune} />
      <div className="absolute bottom-0 left-1/2 top-11 hidden w-[min(1200px,calc(100%-4rem))] -translate-x-1/2 overflow-clip rounded-t-[18px] border-x-[5px] border-t-[5px] border-white/40 bg-[#F4F4F4] [box-shadow:#05193C40_0_2px_6px,#05193C66_0_30px_70px] lg:block">
        <SceneWindow scene={scene} priority={scene.key === "feedback"} />
        {/* Fade the window out behind the pocket */}
        <div className="absolute inset-x-0 bottom-77.5 h-35 bg-linear-to-b from-[#F8F8F8]/0 to-[#F8F8F8]" />
        <div className="absolute inset-x-0 bottom-0 h-77.5 bg-[#F8F8F8]" />
      </div>
      <Pocket scene={scene} />
    </div>
  );
}

function Particles({ burst, color, onDone }: { burst: Burst; color: string; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  done.current = onDone;

  useLayoutEffect(() => {
    const dots = Array.from(ref.current?.children ?? []) as HTMLElement[];
    const animations = dots.flatMap((dot, index) => {
      const angle = (index / dots.length) * Math.PI * 2;
      const distance = 110 + (index % 3) * 60;
      const x = Math.cos(angle) * distance;
      const y = Math.sin(angle) * distance;
      return [
        dot.animate(
          [
            { transform: "translate(-50%, -50%) scale(1) rotate(0deg)" },
            { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(0.5) rotate(160deg)` },
          ],
          { duration: PARTICLE_MS, easing: "cubic-bezier(0.2, 0.6, 0.35, 1)", fill: "forwards" },
        ),
        // Stay solid for most of the flight, then fade.
        dot.animate([{ opacity: 1 }, { opacity: 1, offset: 0.65 }, { opacity: 0 }], {
          duration: PARTICLE_MS,
          fill: "forwards",
        }),
      ];
    });
    void Promise.all(animations.map((animation) => animation.finished))
      .then(() => done.current())
      .catch(() => {});
    return () => animations.forEach((animation) => animation.cancel());
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute z-20"
      style={{ left: burst.particleX, top: burst.particleY }}
    >
      {Array.from({ length: 18 }, (_, index) => (
        <span
          key={index}
          className={cn("absolute block border-2 border-white [box-shadow:#05193C59_0_4px_10px]", index % 2 ? "rounded-full" : "rounded-[5px]")}
          style={{ backgroundColor: color, width: 13 + (index % 3) * 8, height: 13 + (index % 3) * 8 }}
        />
      ))}
    </div>
  );
}

function HeroButton({
  href,
  event,
  className,
  style,
  children,
}: {
  href: string;
  event: string;
  className: string;
  style: CSSProperties;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      data-sln-event={event}
      style={style}
      className={cn(
        "inline-flex h-13.5 items-center justify-center rounded-[14px] px-7 text-base font-semibold hover:-translate-y-px motion-reduce:transform-none",
        focusRingClass,
        className,
      )}
    >
      {children}
    </Link>
  );
}

const notchLine = "M0 2.75C40 2.75 40 58.75 86 58.75H334C380 58.75 380 2.75 420 2.75";

/** The pocket flap: a sand sheet with a dip cut out of its top edge. Desktop only. */
function Pocket({ scene }: { scene: Scene }) {
  const side = "linear-gradient(#000, #000)";
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-100 lg:block">
      <div className="absolute inset-0 [filter:drop-shadow(0_-6px_18px_#05193C38)]">
        <div
          className="absolute inset-0"
          style={{
            backgroundColor: scene.flap,
            maskImage: `url(/landing/notch.svg), ${side}, ${side}, ${side}`,
            maskSize: "420px 60px, calc(50% - 209px) 60px, calc(50% - 209px) 60px, 100% calc(100% - 60px)",
            maskPosition: "50% 0, 0 2px, 100% 2px, 0 60px",
            maskRepeat: "no-repeat",
          }}
        >
          <Sand grain="light" dunes="flap" tone={scene.flapDune} />
        </div>
      </div>
      {(["left-0", "right-0"] as const).map((edge) => (
        <div
          key={edge}
          className={cn("absolute top-0.5 h-1 w-[calc(50%-209px)] border-t-[1.5px] [box-shadow:#fff_0_1.5px_0_inset]", edge)}
          style={{ borderColor: scene.flapLine }}
        />
      ))}
      <svg className="absolute left-1/2 top-0 -translate-x-1/2" width="420" height="62" viewBox="0 0 420 62" fill="none">
        <path d={notchLine} stroke="#fff" strokeWidth="1.5" transform="translate(0 1.5)" />
        <path d={notchLine} stroke={scene.flapLine} strokeWidth="1.5" />
      </svg>
    </div>
  );
}
