"use client";

import { startTransition, useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion, type Transition } from "framer-motion";
import { peekPanelClass } from "@/components/requests/page/notion";
import { useInBrowser } from "@/hooks/useInBrowser";

// Opening eases into place without leaping the first frames. Closing is shorter and leaves
// cleanly: a long tail there reads as slowness.
const OPEN: Transition = { duration: 0.28, ease: [0.33, 1, 0.68, 1] };
const CLOSE: Transition = { duration: 0.18, ease: [0.4, 0, 0.6, 1] };

/**
 * The side peek as a sliding door. Pass the panel's contents while something is open and
 * nothing once it is shut. The last contents stay on screen while the door slides out.
 *
 * Only the panel moves, by `transform`, which the browser animates off the main thread,
 * so loading what's inside can't make it stutter. The page makes room for it in one step:
 * globals.css reads `data-peek-door` for that.
 */
export default function PeekDoor({ children }: { children: ReactNode }) {
  return (
    // Already open when the page arrived (a refresh, a shared link), it stands still.
    <AnimatePresence initial={false}>{children ? <Door key="door">{children}</Door> : null}</AnimatePresence>
  );
}

function Door({ children }: { children: ReactNode }) {
  const present = useIsPresent();
  const reduced = useReducedMotion();
  // Contents that are slow to build would hold back the slide, so the door sets off first.
  const inBrowser = useInBrowser();
  const [ready, setReady] = useState(!inBrowser);
  useEffect(() => {
    if (ready) return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => startTransition(() => setReady(true)));
    });
    return () => cancelAnimationFrame(frame);
  }, [ready]);

  return (
    <motion.div
      data-peek-door={present ? "open" : "closing"}
      inert={!present}
      className={peekPanelClass}
      initial={{ transform: "translateX(100%)" }}
      // Dropped on arrival, so it isn't the containing block for anything fixed inside.
      animate={{ transform: "translateX(0%)", transitionEnd: { transform: "none" } }}
      exit={{ transform: ["translateX(0%)", "translateX(100%)"], transition: reduced ? { duration: 0 } : CLOSE }}
      transition={reduced ? { duration: 0 } : OPEN}
    >
      {ready ? children : null}
    </motion.div>
  );
}
