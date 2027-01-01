"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { SECTIONS } from "@/config/sections";
import { SETTINGS_PARAM, canOpenSettingsWindow } from "@/lib/settings/window";

/**
 * Settings have no page of their own outside phones: a `/settings/{section}`
 * address (a link in an email, the way back from Stripe or GitHub) opens the
 * window over the requests list instead, keeping any query it came with.
 * The page underneath stays hidden on wide screens while that happens.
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
  return <div className={known ? "lg:hidden" : undefined}>{children}</div>;
}
