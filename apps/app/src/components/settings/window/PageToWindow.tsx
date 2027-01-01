"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { SECTIONS, getSectionMeta } from "@/config/sections";
import { cn } from "@featul/ui/lib/utils";
import { SettingsPlainContext } from "@/components/settings/global/plain";
import { notion } from "@/components/requests/page/notion";
import { SETTINGS_PARAM, canOpenSettingsWindow } from "@/lib/settings/window";

/**
 * Settings have no page of their own outside phones: a `/settings/{section}`
 * address (a link in an email, the way back from Stripe or GitHub) opens the
 * window over the requests list instead, keeping any query it came with.
 * The page underneath stays hidden on wide screens while that happens.
 * On phones the page is the window's design: its heading, then the section in
 * plain rows and table wells.
 */
export default function SettingsPageToWindow({
  slug,
  section,
  children,
}: {
  slug: string;
  section: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  React.useEffect(() => {
    if (!canOpenSettingsWindow()) return;
    if (!SECTIONS.some((s) => s.value === section)) return;
    const params = new URLSearchParams(window.location.search);
    params.set(SETTINGS_PARAM, section);
    router.replace(`/workspaces/${slug}/requests?${params.toString()}`);
  }, [router, slug, section]);

  const known = SECTIONS.some((s) => s.value === section);
  const meta = getSectionMeta(section);
  return (
    <div data-settings-plain className={cn("mx-auto w-full max-w-[720px] pt-5", known && "min-[46rem]:hidden")}>
      <div className="pb-6">
        <h1 className={cn("text-[24px] leading-[30px] font-bold tracking-[-0.02em]", notion.text)}>{meta.label}</h1>
        <p className={cn("mt-1 text-sm", notion.label)}>{meta.desc}</p>
      </div>
      <SettingsPlainContext.Provider value>{children}</SettingsPlainContext.Provider>
    </div>
  );
}
