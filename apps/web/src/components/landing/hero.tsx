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
import { HairlineCrosses, hairline } from "./hairline";
import { PhoneScene, type PhoneSceneName } from "./phone-scenes";
import { PageStack } from "./print";
import { Sand } from "./sand";
import { displayClass, focusRingClass, frameColumnClass } from "./shared";

type SceneKey = PhoneSceneName | "claude";

type Scene = {
  key: SceneKey;
  label: string;
  /** Tab label on smaller screens, where all five have to fit. */
  short: string;
  /** The panel. */
  panel: string;
  dune: string;
  grain: "light" | "mid";
  /** Headline and body colour on the panel, and the label of its open tab. */
  ink: string;
  sub: string;
  /** The tab's number: on navy while the tab is closed, and on the panel once it is open. */
  number: string;
  openNumber: string;
  /** Background of the main button and text of the second one. */
  button: string;
  image?: { src: string; width: number; height: number; alt: string };
};

const scenes: Scene[] = [
  {
    key: "feedback",
    label: "Feedback boards",
    short: "Boards",
    panel: "#2F7BD8",
    dune: "#569EEC",
    grain: "mid",
    ink: "#FFFFFF",
    sub: "#EAF3FF",
    number: "#8FC1FF",
    openNumber: "#FFD86B",
    button: "#0B1E40",
    image: { src: "/landing/app-hero.webp", width: 1760, height: 1100, alt: "The Featul requests inbox with statuses, votes and comments" },
  },
  {
    key: "roadmap",
    label: "Roadmap",
    short: "Roadmap",
    panel: "#FFC6A1",
    dune: "#FFA870",
    grain: "light",
    ink: "#3A1705",
    sub: "#5A2E14",
    number: "#FFC6A1",
    openNumber: "#3A170599",
    button: "#3A1705",
    image: { src: "/landing/app-roadmap.webp", width: 1760, height: 1320, alt: "The Featul roadmap with Pending, Review and Planned columns" },
  },
  {
    key: "changelog",
    label: "Changelog",
    short: "Changelog",
    panel: "#ABE8CB",
    dune: "#7FD8AD",
    grain: "light",
    ink: "#06301F",
    sub: "#17503A",
    number: "#ABE8CB",
    openNumber: "#06301F99",
    button: "#06301F",
    image: { src: "/landing/app-changelog.webp", width: 1760, height: 1320, alt: "Writing a changelog entry in the Featul editor" },
  },
  {
    key: "help",
    label: "Help center",
    short: "Help",
    panel: "#CDC0FA",
    dune: "#AE9BF4",
    grain: "light",
    ink: "#1F1450",
    sub: "#3B2F78",
    number: "#CDC0FA",
    openNumber: "#1F145099",
    button: "#1F1450",
    image: { src: "/landing/app-help.webp", width: 1760, height: 1320, alt: "A Featul help center article about setting up a custom domain" },
  },
  {
    key: "claude",
    label: "Works with Claude",
    short: "Claude",
    panel: "#FFD86B",
    dune: "#F5C444",
    grain: "light",
    ink: "#2A1D00",
    sub: "#4A3A06",
    number: "#FFD86B",
    openNumber: "#2A1D0099",
    button: "#2A1D00",
  },
];

const BURST_MS = 750;
const PARTICLE_MS = 900;
/** The copy waits for the burst to get going, then arrives one piece at a time. */
const REVEAL = { delay: 280, stagger: 110, duration: 550 };

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Burst = { x: number; y: number; particleX: number; particleY: number; id: number };

/**
 * A square frame drawn in hairlines: five numbered tabs across the top, the open one filled in,
 * and the panel under them with the product inside. Each tab bursts the panel into its own
 * colour and screenshot. Sheets of the sections below stick out from under it.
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

  /** Bursts the panel into the chosen colour and screenshot. The page stays where it is. */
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
        particleY: tab.bottom - column.top,
        id: Date.now(),
      });
    }
    setActive(key);
  }

  const layers = previous ? [previous, active] : [active];

  return (
    <section className="relative pt-2 sm:pt-4">
      <div ref={columnRef} className={frameColumnClass}>
        <div className="relative">
          <div role="group" aria-label="Product areas" className={cn("grid grid-cols-5 border-x border-t", hairline)}>
            {scenes.map((item, index) => {
              const selected = item.key === active;
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={selected}
                  aria-label={item.label}
                  onClick={(event) => choose(event, item.key)}
                  className={cn(
                    "relative flex h-12 min-w-0 cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap px-0.5 text-[11px] font-medium transition-colors duration-300 focus-visible:-outline-offset-4 min-[440px]:text-[13px] md:h-16 md:justify-start md:px-5 md:text-base lg:px-6",
                    index > 0 && cn("border-l", hairline),
                    selected ? "font-semibold" : "text-[#C8D6EE] hover:bg-white/5 hover:text-white",
                    focusRingClass,
                  )}
                  style={selected ? { backgroundColor: item.panel, color: item.ink } : undefined}
                >
                  {selected ? <Sand grain={item.grain} /> : null}
                  <span
                    className="relative hidden font-[family-name:var(--font-geist-mono)] text-sm md:inline"
                    style={{ color: selected ? item.openNumber : item.number }}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="relative truncate xl:hidden">{item.short}</span>
                  <span className="relative hidden truncate xl:inline">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div
            ref={panelRef}
            className={cn("relative flex flex-col overflow-clip border-x border-t lg:block lg:h-160 xl:h-175", hairline)}
            style={{ backgroundColor: scene.panel }}
          >
            {layers.map((key) => (
              <Backdrop
                key={key}
                scene={scenes.find((item) => item.key === key)!}
                burst={previous && key === active ? burst : null}
                onBurstEnd={() => setPrevious(null)}
              />
            ))}

            <div
              ref={copyRef}
              className="relative flex flex-col gap-6 px-5 pb-8 pt-9 sm:px-8 sm:pt-12 lg:absolute lg:inset-x-0 lg:top-0 lg:flex-row lg:items-end lg:justify-between lg:gap-10 lg:p-14"
              style={{ "--ink": scene.ink, "--sub": scene.sub } as CSSProperties}
            >
              <h1
                className={cn(
                  displayClass,
                  "max-w-160 text-balance text-[44px] leading-[0.98] tracking-[-0.025em] text-[var(--ink)] transition-colors duration-500 sm:text-6xl lg:w-[54%] lg:text-[clamp(52px,5.6vw,84px)] lg:leading-[0.95]",
                )}
              >
                {landingHero.title}
              </h1>
              <div className="flex flex-col items-start gap-6 lg:w-95 lg:shrink-0 lg:pb-1">
                <p className="max-w-130 text-pretty text-[17px] leading-7 text-[var(--sub)] transition-colors duration-500 lg:text-lg lg:leading-7">
                  {landingHero.description}
                </p>
                <div className="flex flex-wrap gap-3">
                  <HeroButton
                    href={APP_URL}
                    event="cta: start for free clicked"
                    className="text-white [box-shadow:#FFFFFF38_0_1px_0_inset,#05193C59_0_10px_24px_-8px]"
                    style={{ backgroundColor: scene.button }}
                  >
                    {landingHero.primary}
                  </HeroButton>
                  <HeroButton
                    href={landingHero.secondaryHref}
                    event="cta: live demo clicked"
                    className="bg-white [box-shadow:#05193C33_0_10px_24px_-8px]"
                    style={{ color: scene.button }}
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
                "relative mx-4 overflow-clip rounded-t-xl border-x-[1.5px] border-t-[1.5px] border-white bg-[#F4F4F4] animate-in fade-in zoom-in-95 duration-500 motion-reduce:animate-none sm:mx-8 lg:hidden",
                // Screenshots are cropped; the drawn scenes are as tall as they need to be.
                scene.image ? "md:h-100" : "mb-4 rounded-b-xl border-b-[1.5px] sm:mb-8",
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

          <HairlineCrosses />
        </div>

        <PageStack />

        {burst ? <Particles key={burst.id} burst={burst} color={scene.panel} onDone={() => setBurst(null)} /> : null}
      </div>
    </section>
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

/** The panel's colour and, on large screens, the app window rising from its bottom edge. */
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
      <div className="absolute inset-x-14 bottom-0 top-75 hidden overflow-clip rounded-t-xl border-x-[1.5px] border-t-[1.5px] border-white bg-[#F4F4F4] [box-shadow:#05193C40_0_2px_6px,#05193C66_0_30px_70px] lg:block xl:top-86">
        <SceneWindow scene={scene} priority={scene.key === "feedback"} />
      </div>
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
          className={cn("absolute block border-2 border-white [box-shadow:#05193C59_0_4px_10px]", index % 2 ? "rounded-full" : "rounded-[3px]")}
          style={{ backgroundColor: color, width: 11 + (index % 3) * 7, height: 11 + (index % 3) * 7 }}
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
        "inline-flex h-12.5 items-center justify-center rounded-[10px] px-5.5 text-[17px] font-semibold transition-[background-color,color,transform] duration-500 hover:-translate-y-px motion-reduce:transform-none",
        focusRingClass,
        className,
      )}
    >
      {children}
    </Link>
  );
}
