"use client"

import React from "react"
import { useTheme } from "next-themes"
import { cn } from "@featul/ui/lib/utils"
import SectionCard from "@/components/settings/global/SectionCard"
import { plainGroupsClass, useSettingsPlain } from "@/components/settings/global/plain"
import { notion } from "@/components/requests/page/notion"

type ThemeOption = "light" | "dark" | "system"

const THEMES: Array<{ key: ThemeOption; label: string }> = [
  { key: "light", label: "Light" },
  { key: "dark", label: "Dark" },
  { key: "system", label: "System" },
]

/** How Featul looks for you: light, dark, or following your device. */
export default function Appearance() {
  const { theme = "system", systemTheme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  const plain = useSettingsPlain()
  React.useEffect(() => {
    setMounted(true)
  }, [])

  // Until the browser has read the saved theme, no card is picked.
  const current = mounted ? (theme as ThemeOption) : null

  return (
    <section className={plain ? plainGroupsClass : "mx-auto flex w-full max-w-4xl flex-col gap-8"}>
      <SectionCard title="Theme">
        <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-3.5 pt-1.5">
          {THEMES.map((option) => {
            const picked = option.key === current
            return (
              <button
                key={option.key}
                type="button"
                role="radio"
                aria-checked={picked}
                onClick={() => setTheme(option.key)}
                className="group flex min-w-0 cursor-pointer flex-col gap-2 rounded-[10px] text-left outline-none"
              >
                <span
                  className={cn(
                    "flex h-24 overflow-hidden sm:h-28 rounded-[10px] border border-[#e9e9e7] transition-[outline-color] dark:border-white/10",
                    "outline-2 outline-offset-2",
                    picked
                      ? "outline-[#2383E2]"
                      : "outline-transparent group-hover:outline-[#37352f]/15 group-focus-visible:outline-[#2383E2]/60 dark:group-hover:outline-white/15",
                  )}
                >
                  <ThemePreview theme={option.key} />
                </span>
                <span
                  className={cn(
                    "truncate text-[13px]",
                    picked ? cn("font-medium", notion.text) : notion.label,
                  )}
                >
                  {option.label}
                  {option.key === "system" && mounted && systemTheme ? (
                    <span className={cn("hidden font-normal sm:inline", notion.faint)}> · {systemTheme} right now</span>
                  ) : null}
                </span>
              </button>
            )
          })}
        </div>
      </SectionCard>
    </section>
  )
}

const PALETTES = {
  light: { page: "bg-white", side: "bg-[#F7F6F3]", sideBar: "bg-[#E3E2E0]", title: "bg-[#37352F]", line: "bg-[#E9E9E7]" },
  dark: { page: "bg-[#191919]", side: "bg-[#202020]", sideBar: "bg-[#3A3A3A]", title: "bg-[#D4D4D4]", line: "bg-[#2F2F2F]" },
}

/** A tiny drawing of the app in a theme; System shows light and dark side by side. */
function ThemePreview({ theme }: { theme: ThemeOption }) {
  if (theme === "system") {
    return (
      <>
        <PreviewPage palette={PALETTES.light} short />
        <PreviewPage palette={PALETTES.dark} short />
      </>
    )
  }
  const palette = PALETTES[theme]
  return (
    <>
      <span aria-hidden className={cn("flex w-[28%] max-w-[46px] shrink-0 flex-col gap-1.5 p-2", palette.side)}>
        <span className={cn("h-[5px] rounded-[3px]", palette.sideBar)} />
        <span className={cn("h-[5px] w-[60%] rounded-[3px]", palette.sideBar)} />
        <span className={cn("h-[5px] rounded-[3px]", palette.sideBar)} />
      </span>
      <PreviewPage palette={palette} />
    </>
  )
}

function PreviewPage({ palette, short }: { palette: (typeof PALETTES)["light"]; short?: boolean }) {
  return (
    <span aria-hidden className={cn("flex min-w-0 flex-1 flex-col gap-[7px] p-3", palette.page)}>
      <span className={cn("h-2 rounded-[3px]", short ? "w-11 max-w-full" : "w-[60px] max-w-full", palette.title)} />
      <span className={cn("h-[5px] rounded-[3px]", palette.line)} />
      <span className={cn("h-[5px] rounded-[3px]", palette.line)} />
      {short ? null : <span className={cn("h-[5px] w-[70%] rounded-[3px]", palette.line)} />}
    </span>
  )
}
