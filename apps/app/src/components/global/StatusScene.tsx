"use client";

import type { ReactNode } from "react";
import { Bricolage_Grotesque } from "next/font/google";
import {
  Illustration,
  type IllustrationName,
} from "@featul/ui/components/illustration";
import { Sand } from "@/components/brand/sand";

// The website's heading face. Not preloaded, as only these pages use it.
const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
  display: "swap",
  preload: false,
});

/** A plain full-screen page for dead ends, such as a missing page or a workspace with no access. */
export default function StatusScene({
  illustration,
  title,
  description,
  children,
}: {
  illustration: IllustrationName;
  title: string;
  description: ReactNode;
  /** The actions under the copy. */
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 bg-[#F9F6EE] dark:bg-background">
      {/* The website's gritty sand, behind the whole page */}
      <div aria-hidden className="dark:hidden">
        <Sand grain="light" />
      </div>
      <div aria-hidden className="hidden dark:block">
        <Sand grain="dark" />
      </div>

      <main className="absolute inset-0 flex overflow-y-auto px-6 py-10">
        <div className="m-auto flex w-full flex-col items-center text-center text-foreground">
          <Illustration
            name={illustration}
            size={88}
            className="text-primary [--illo-face:#F9F6EE] dark:text-primary dark:[--illo-face:var(--background)]"
          />
          <h1
            className={`${bricolage.className} mt-6 text-3xl font-bold [font-variation-settings:'wdth'_85,'opsz'_96] sm:text-4xl`}
          >
            {title}
          </h1>
          <p className="mt-3 max-w-sm text-pretty text-base leading-7 text-muted-foreground">
            {description}
          </p>
          <div className="mt-7 flex w-full max-w-xs flex-col gap-3 sm:w-auto sm:max-w-none sm:flex-row">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
