"use client";

import React from "react";
import { MotionConfig } from "framer-motion";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import { relativeTime } from "@/lib/time";
import {
  DEFAULT_PREFS,
  PREFS_COOKIE,
  exactDate,
  prefsAttributes,
  samePrefs,
  serializePrefs,
  type Prefs,
  type Theme,
} from "@/lib/prefs";

/** Signed in: whether the account already has saved settings. Signed out: null. */
export type PrefsAccount = { saved: boolean } | null;

type PrefsContextValue = {
  prefs: Prefs;
  account: PrefsAccount;
  setPref: <K extends keyof Prefs>(key: K, value: Prefs[K]) => void;
  /** Takes the signed-in account's settings, read by the server. */
  adoptAccount: (prefs: Prefs, saved: boolean) => void;
};

const PrefsContext = React.createContext<PrefsContextValue>({
  prefs: DEFAULT_PREFS,
  account: null,
  setPref: () => {},
  adoptAccount: () => {},
});

const ONE_YEAR = 60 * 60 * 24 * 365;

/** Puts the settings on <html> for globals.css, the same attributes the server drew. */
function applyToDocument(prefs: Prefs) {
  const root = document.documentElement;
  for (const name of ["data-open-in", "data-text-size", "data-rows", "data-dates", "data-reduce-motion"]) {
    root.removeAttribute(name);
  }
  for (const [name, value] of Object.entries(prefsAttributes(prefs))) root.setAttribute(name, value);
}

/** This browser's copy, which the server paints with before it knows who you are. */
function writeCookie(prefs: Prefs) {
  const value = serializePrefs(prefs);
  if (document.cookie.split("; ").includes(`${PREFS_COOKIE}=${value}`)) return;
  document.cookie = `${PREFS_COOKIE}=${value}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
}

async function saveToAccount(prefs: Prefs) {
  try {
    const res = await client.account.savePreferences.$post({ prefs });
    if (!res.ok) throw new Error(String(res.status));
  } catch {
    toast.error("Couldn't save this to your account. It's kept in this browser.");
  }
}

/**
 * The person's Appearance settings: saved to their account so every device
 * gets them, and to a cookie so the server paints with them on a refresh.
 */
export function PrefsProvider({
  initialPrefs,
  account: initialAccount = null,
  children,
}: {
  initialPrefs?: Prefs;
  account?: PrefsAccount;
  children: React.ReactNode;
}) {
  const [prefs, setPrefs] = React.useState<Prefs>(initialPrefs ?? DEFAULT_PREFS);
  const [account, setAccount] = React.useState<PrefsAccount>(initialAccount);
  const prefsRef = React.useRef(prefs);
  const accountRef = React.useRef(account);
  // Set once this page has written the settings to the account.
  const uploadedRef = React.useRef(false);

  const setPref = React.useCallback(<K extends keyof Prefs>(key: K, value: Prefs[K]) => {
    const next = { ...prefsRef.current, [key]: value };
    if (samePrefs(next, prefsRef.current)) return;
    prefsRef.current = next;
    setPrefs(next);
    writeCookie(next);
    applyToDocument(next);
    if (accountRef.current) {
      uploadedRef.current = true;
      void saveToAccount(next);
    }
  }, []);

  const adoptAccount = React.useCallback((next: Prefs, saved: boolean) => {
    accountRef.current = { saved };
    setAccount((current) => (current?.saved === saved ? current : { saved }));
    if (samePrefs(next, prefsRef.current)) return;
    prefsRef.current = next;
    setPrefs(next);
    writeCookie(next);
    applyToDocument(next);
  }, []);

  // Signed in: keep this browser's cookie in step with the account, and give
  // an account with nothing saved yet the settings this browser had.
  React.useEffect(() => {
    if (!account) return;
    writeCookie(prefsRef.current);
    if (!account.saved && !uploadedRef.current) {
      uploadedRef.current = true;
      void saveToAccount(prefsRef.current);
    }
  }, [account]);

  const value = React.useMemo(
    () => ({ prefs, account, setPref, adoptAccount }),
    [prefs, account, setPref, adoptAccount],
  );

  return (
    <PrefsContext.Provider value={value}>
      {/* Reduce motion stills framer-motion too, which globals.css can't reach. */}
      <MotionConfig reducedMotion={prefs.reduceMotion ? "always" : "user"}>{children}</MotionConfig>
    </PrefsContext.Provider>
  );
}

/**
 * Drawn by the workspace layout with the account's settings, so signing in
 * (which doesn't reload the page) still brings them in.
 */
export function PrefsSync({ prefs, saved }: { prefs: Prefs; saved: boolean }) {
  const { adoptAccount } = usePrefs();
  const key = serializePrefs(prefs);
  React.useEffect(() => {
    adoptAccount(prefs, saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the settings, by value
  }, [key, saved, adoptAccount]);
  return null;
}

/**
 * Keeps next-themes and the account's theme together: the account's theme is
 * used where it was saved, and a theme picked here (Appearance, the hotkey) is saved.
 */
export function ThemeSync() {
  const { theme, setTheme } = useTheme();
  const { prefs, account, setPref } = usePrefs();
  const last = React.useRef<{ theme?: string; pref?: Theme }>({});

  React.useEffect(() => {
    if (!theme || !account) return;
    const themeChanged = last.current.theme !== theme;
    const prefChanged = last.current.pref !== prefs.theme;
    last.current = { theme, pref: prefs.theme };
    // Nothing new (a re-run, as Strict Mode does): leave a pending change be.
    if (theme === prefs.theme || (!themeChanged && !prefChanged)) return;
    // The account's choice wins when it's what changed (or was saved before).
    if (prefChanged && (!themeChanged || account.saved)) setTheme(prefs.theme);
    else setPref("theme", theme as Theme);
  }, [theme, prefs.theme, account, setTheme, setPref]);

  return null;
}

export function usePrefs() {
  return React.useContext(PrefsContext);
}

/** When something happened, as "2d ago" or as the date, as the person chose in Appearance. */
export function useTimeLabel() {
  const { dates } = usePrefs().prefs;
  return React.useCallback(
    (date: string) => {
      if (dates === "relative") return relativeTime(date);
      const value = new Date(date);
      return Number.isNaN(value.getTime()) ? "" : exactDate(value);
    },
    [dates],
  );
}
