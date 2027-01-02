"use client";

import React from "react";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "framer-motion";
import { cn } from "@featul/ui/lib/utils";
import { BackIcon, CaretDownIcon, CaretUpIcon, ForwardIcon, SparklesIcon } from "@/components/global/icons";
import { BarTip } from "@/components/requests/page/RequestBar";
import { notion } from "@/components/requests/page/notion";
import { AnswerText } from "./HelpAskDialog";
import { useHelpAnswerTrail, type HelpAnswerTrail } from "./articlePeek";

const EASE = [0.33, 1, 0.68, 1] as const;

/** An element's size, kept up to date as it changes. */
function useSize(ref: React.RefObject<HTMLElement | null>) {
  const [size, setSize] = React.useState<{ width: number; height: number } | null>(null);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize({ width: el.offsetWidth, height: el.offsetHeight });
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}

const roundButton =
  "flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#9CC9E6] disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent [&_svg]:size-4";

/**
 * The answer an article was opened from (Paper "Pill + answer 2"): a dark pill at the foot of the
 * peek with the question, the sources to step through and the way back. Unfolded, it grows into
 * one card with the whole answer, the sentence this article backs up in white.
 */
export function HelpAnswerPill({
  trail,
  currentId,
  onOpen,
  onClose,
}: {
  trail: HelpAnswerTrail;
  currentId: string;
  onOpen: (slug: string) => void;
  onClose: () => void;
}) {
  const unfolded = useHelpAnswerTrail((state) => state.unfolded);
  const setUnfolded = useHelpAnswerTrail((state) => state.setUnfolded);
  const reduced = useReducedMotion();
  const transition: Transition = reduced ? { duration: 0 } : { type: "spring", bounce: 0.18, duration: 0.5 };
  const fade = (delay: number): Transition => (reduced ? { duration: 0 } : { duration: 0.2, delay, ease: EASE });
  const roomRef = React.useRef<HTMLDivElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const size = useSize(contentRef);
  const room = useSize(roomRef);
  // The card is as wide as the peek allows, up to 500px (the wrapper's side padding is 16px each).
  const cardWidth = Math.min(500, Math.max(280, (room?.width ?? 532) - 32));

  const { cited } = trail;
  const index = cited.findIndex((c) => c.id === currentId);
  const current = index >= 0 ? cited[index] : undefined;
  const prev = index > 0 ? cited[index - 1] : index < 0 ? cited.at(-1) : undefined;
  const next = index >= 0 ? cited[index + 1] : cited[0];

  const back = () => {
    useHelpAnswerTrail.getState().setReopen(trail.question);
    onClose();
  };

  const question = trail.question.charAt(0).toUpperCase() + trail.question.slice(1);

  const sources =
    cited.length > 1 ? (
      <div className="flex items-center">
        <BarTip label={prev ? `Source ${prev.number}: ${prev.title}` : "No earlier source"}>
          <span className="inline-flex" tabIndex={prev ? -1 : 0}>
            <button type="button" aria-label="Previous source" disabled={!prev} onClick={() => prev && onOpen(prev.slug)} className={roundButton}>
              <BackIcon />
            </button>
          </span>
        </BarTip>
        <div className="flex items-center gap-1 px-1">
          {cited.map((c, i) => (
            <BarTip key={c.id} label={`Source ${c.number}: ${c.title}`}>
              <button
                type="button"
                aria-label={`Source ${c.number}: ${c.title}`}
                aria-current={i === index ? "page" : undefined}
                onClick={() => i !== index && onOpen(c.slug)}
                className="flex h-4 cursor-pointer items-center focus-visible:outline-2 focus-visible:outline-[#9CC9E6]"
              >
                <motion.span
                  layout
                  transition={transition}
                  className={cn("block h-1.5 rounded-full", i === index ? "w-4 bg-[#9CC9E6]" : "w-1.5 bg-[#5E5E5B] hover:bg-[#8E8E8B]")}
                />
              </button>
            </BarTip>
          ))}
        </div>
        <BarTip label={next ? `Source ${next.number}: ${next.title}` : "No later source"}>
          <span className="inline-flex" tabIndex={next ? -1 : 0}>
            <button type="button" aria-label="Next source" disabled={!next} onClick={() => next && onOpen(next.slug)} className={roundButton}>
              <ForwardIcon />
            </button>
          </span>
        </BarTip>
      </div>
    ) : null;

  const backButton = (
    <button
      type="button"
      onClick={back}
      className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-white pl-2 pr-3 text-[13px] font-medium leading-4 text-[#2A2A2A] transition-colors hover:bg-[#EDEDEC] focus-visible:outline-2 focus-visible:outline-[#9CC9E6] [&_svg]:size-3.5"
    >
      <BackIcon aria-hidden />
      Back to the answer
    </button>
  );

  return (
    <motion.div
      ref={roomRef}
      initial={reduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduced ? { duration: 0 } : { duration: 0.28, ease: EASE, delay: 0.12 }}
      className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center px-4"
    >
      <motion.section
        aria-label="The answer this article was opened from"
        // The shell grows to whatever is inside, measured, so the pill and the card blend into each other.
        initial={false}
        animate={{ width: size?.width ?? 0, height: size?.height ?? 0, borderRadius: unfolded ? 20 : (size?.height ?? 36) / 2 }}
        transition={transition}
        className={cn(
          "pointer-events-auto relative overflow-hidden bg-[#2A2A2A] text-white shadow-[0_10px_30px_rgba(15,15,15,0.22),0_2px_6px_rgba(15,15,15,0.12)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_10px_30px_rgba(0,0,0,0.5)]",
          notion.font,
        )}
      >
        {/* Held at the bottom centre, so the card rises out of the pill and folds back down into it. */}
        <div ref={contentRef} className="absolute bottom-0 left-1/2 w-max -translate-x-1/2">
          <AnimatePresence initial={false} mode="popLayout">
            {unfolded ? (
              <motion.div
                key="card"
                initial={{ opacity: 0, filter: "blur(4px)" }}
                animate={{ opacity: 1, filter: "blur(0px)", transition: fade(0.08) }}
                exit={{ opacity: 0, filter: "blur(4px)", transition: fade(0) }}
                style={{ width: cardWidth }}
                className="flex flex-col p-[5px]"
              >
                <div className="flex items-start gap-2.5 px-3 pb-2 pt-2.5">
                  <SparklesIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-[#9CC9E6]" />
                  <h3 className="m-0 min-w-0 flex-1 text-sm font-semibold leading-5 text-white">{question}</h3>
                  <BarTip label="Fold the answer">
                    <button type="button" aria-label="Fold the answer" aria-expanded onClick={() => setUnfolded(false)} className={cn(roundButton, "-mr-1 -mt-0.5 bg-white/[0.08] [&_svg]:size-3")}>
                      <CaretDownIcon />
                    </button>
                  </BarTip>
                </div>
                <div className="max-h-[min(40vh,320px)] overflow-y-auto px-3 pb-3 [scrollbar-width:thin]">
                  <AnswerText
                    text={trail.answer}
                    sources={trail.sources}
                    activeNumber={current?.number}
                    className="text-[14px] leading-[22px] text-[#A6A6A3]"
                    activeTextClassName="text-white"
                    citeClassName="bg-white/[0.08] font-semibold text-[#8E8E8B] hover:bg-white/[0.14] hover:text-white"
                    activeCiteClassName="bg-[#9CC9E6]/[0.16] font-semibold text-[#9CC9E6]"
                    onCite={(source, _number, event) => {
                      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
                      event.preventDefault();
                      if (source.id !== currentId) onOpen(source.slug);
                    }}
                  />
                </div>
                <div className="flex items-center gap-1 rounded-full bg-[#333333] p-1 pl-3">
                  <span className="pr-1 text-xs font-medium leading-4 text-white/50">Source</span>
                  {sources ?? (current ? <span className="px-1 text-xs tabular-nums text-[#9CC9E6]">{current.number}</span> : null)}
                  <div className="flex-1" />
                  {backButton}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="pill"
                initial={{ opacity: 0, filter: "blur(4px)" }}
                animate={{ opacity: 1, filter: "blur(0px)", transition: fade(0.06) }}
                exit={{ opacity: 0, filter: "blur(4px)", transition: fade(0) }}
                className="w-max p-1"
              >
                <div className="flex w-max items-center gap-1">
                  <BarTip label="Show the answer">
                    <button
                      type="button"
                      aria-expanded={false}
                      onClick={() => setUnfolded(true)}
                      className="inline-flex h-7 min-w-0 max-w-[15rem] cursor-pointer items-center gap-2 rounded-full pl-2.5 pr-2 text-[13px] font-medium leading-4 text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#9CC9E6]"
                    >
                      <SparklesIcon aria-hidden className="size-3.5 shrink-0 text-[#9CC9E6]" />
                      <span className="truncate">{question}</span>
                      <CaretUpIcon aria-hidden className="size-3 shrink-0 text-white/60" />
                    </button>
                  </BarTip>
                  {sources ? (
                    <>
                      <span aria-hidden className="h-4 w-px shrink-0 bg-white/[0.12]" />
                      {sources}
                    </>
                  ) : null}
                  {backButton}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.section>
    </motion.div>
  );
}
