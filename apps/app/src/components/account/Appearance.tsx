"use client"

import React from "react"
import { useTheme } from "next-themes"
import { toast } from "sonner"
import { Switch } from "@featul/ui/components/switch"
import { cn } from "@featul/ui/lib/utils"
import {
  CalendarEventIcon,
  ContrastIcon,
  PauseIcon,
  PeekIcon,
  SpacingIcon,
  StartPageIcon,
  TextSizeIcon,
} from "@/components/global/icons"
import { notion } from "@/components/requests/page/notion"
import { usePrefs } from "@/components/providers/PrefsProvider"
import SectionCard from "@/components/settings/global/SectionCard"
import { plainGroupsClass, useSettingsPlain } from "@/components/settings/global/plain"
import {
  PropertyList,
  PropertyMuted,
  PropertyRow,
  propertyTextClass,
  propertyValueClass,
} from "@/components/settings/global/properties"
import { ChoiceTiles, bar, themeChoices, tileBg, tileLine, type Choice } from "@/components/settings/branding/pickers"
import { SentencePicker } from "@/components/settings/integrations/row"
import { relativeTime } from "@/lib/time"
import { exactDate, type Dates, type OpenIn, type Rows, type StartPage, type TextSize } from "@/lib/prefs"

type ThemeOption = "light" | "dark" | "system"

/** Rows whose value is a row of pictures: the label sits level with the pictures, not their names. */
const tileRowClass = "[&>dt]:h-[62px]"

/** The list with a side peek open beside it, or the page on its own. */
function OpenInPicture({ peek }: { peek: boolean }) {
  if (!peek) {
    return (
      <span className={cn("flex flex-1 flex-col items-center gap-1 pt-2", tileBg)}>
        <span className={cn(bar, "h-[5px] w-9 bg-[#C9C8C5] dark:bg-[#6A6A6A]")} />
        <span className={cn(bar, "w-9", tileLine)} />
        <span className={cn(bar, "w-9", tileLine)} />
      </span>
    )
  }
  return (
    <span className={cn("flex flex-1", tileBg)}>
      <span className="flex flex-1 flex-col gap-1 p-[7px]">
        <span className={cn(bar, tileLine)} />
        <span className={cn(bar, tileLine)} />
        <span className={cn(bar, tileLine)} />
      </span>
      <span className="flex w-[30px] flex-col gap-1 bg-[#E3E2E0] p-1.5 dark:bg-[#3A3A3A]">
        <span className={cn(bar, "bg-[#C9C8C5] dark:bg-[#6A6A6A]")} />
        <span className={cn(bar, "w-2.5 bg-[#D5D4D1] dark:bg-[#5A5A5A]")} />
      </span>
    </span>
  )
}

const OPEN_IN: Choice<OpenIn>[] = [
  { key: "peek", label: "Side peek", picture: <OpenInPicture peek /> },
  { key: "page", label: "Full page", picture: <OpenInPicture peek={false} /> },
]

function SizePicture({ size }: { size: string }) {
  return (
    <span className={cn("flex flex-1 items-center justify-center font-medium", tileBg, notion.text, size)}>Aa</span>
  )
}

const TEXT_SIZES: Choice<TextSize>[] = [
  { key: "small", label: "Small", picture: <SizePicture size="text-[13px]" /> },
  { key: "default", label: "Default", picture: <SizePicture size="text-[17px]" /> },
  { key: "large", label: "Large", picture: <SizePicture size="text-[22px]" /> },
]

function RowsPicture({ lines, gap }: { lines: number; gap: string }) {
  return (
    <span className={cn("flex flex-1 flex-col justify-center px-2.5", tileBg, gap)}>
      {Array.from({ length: lines }, (_, i) => (
        <span key={i} className={cn(bar, tileLine)} />
      ))}
    </span>
  )
}

const ROWS: Choice<Rows>[] = [
  { key: "compact", label: "Compact", picture: <RowsPicture lines={4} gap="gap-[3px]" /> },
  { key: "comfortable", label: "Comfortable", picture: <RowsPicture lines={3} gap="gap-[7px]" /> },
]

const START_PAGES: Array<{ key: StartPage; label: string }> = [
  { key: "requests", label: "All requests" },
  { key: "roadmap", label: "Roadmap" },
  { key: "changelog", label: "Changelog" },
  { key: "help", label: "Help Center" },
]

const TWO_DAYS = 2 * 24 * 60 * 60 * 1000

/** The two ways to write dates, side by side, each showing itself on a day two days ago. */
function DatesToggle({ value, onPick }: { value: Dates; onPick: (dates: Dates) => void }) {
  const sample = new Date(Date.now() - TWO_DAYS)
  const options: Array<{ key: Dates; label: string; name: string }> = [
    { key: "relative", label: relativeTime(sample.toISOString()), name: "How long ago" },
    { key: "exact", label: exactDate(sample), name: "The date" },
  ]
  return (
    <div
      role="radiogroup"
      aria-label="Dates"
      className="flex items-center gap-0.5 rounded-[7px] bg-[#37352F]/[0.05] p-0.5 dark:bg-white/[0.05]"
    >
      {options.map((option) => {
        const on = option.key === value
        return (
          <button
            key={option.key}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={option.name}
            onClick={() => onPick(option.key)}
            suppressHydrationWarning
            className={cn(
              "cursor-pointer rounded-[5px] px-2 py-[3px] text-[13px] leading-[18px] transition-colors focus-visible:outline-2 focus-visible:outline-[#2383E2]",
              on
                ? cn(
                    "bg-white shadow-[0_0_0_1px_rgba(15,15,15,0.06),0_1px_2px_rgba(15,15,15,0.08)] dark:bg-[#3A3A3A] dark:shadow-none",
                    notion.text,
                  )
                : cn(notion.label, "hover:text-[#37352F] dark:hover:text-[#E6E6E6]"),
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

/*
 * Settings → Appearance (Paper "Settings · Appearance options (round 2)", 2 ·
 * Everything as pictures): how Featul looks and behaves for you, in this
 * browser. Every pick applies at once and says so.
 */
export default function Appearance() {
  const { theme = "system", setTheme } = useTheme()
  const { prefs, setPref } = usePrefs()
  const [mounted, setMounted] = React.useState(false)
  const plain = useSettingsPlain()
  React.useEffect(() => {
    setMounted(true)
  }, [])

  // Until the browser has read the saved theme, no picture is picked.
  const currentTheme = (mounted ? theme : "") as ThemeOption

  return (
    <section className={plain ? plainGroupsClass : "mx-auto flex w-full max-w-4xl flex-col gap-8"}>
      <SectionCard title="Preferences">
        <PropertyList label="Preferences">
          <PropertyRow icon={ContrastIcon} label="Theme" className={tileRowClass}>
            <ChoiceTiles
              label="Theme"
              value={currentTheme}
              choices={themeChoices("#9B9A97")}
              onPick={(next) => {
                setTheme(next)
                toast.success(
                  next === "system" ? "Theme follows your device" : `Theme set to ${next === "dark" ? "Dark" : "Light"}`,
                )
              }}
            />
          </PropertyRow>
          <PropertyRow icon={PeekIcon} label="Open pages in" className={tileRowClass}>
            <ChoiceTiles
              label="Open pages in"
              value={prefs.openIn}
              choices={OPEN_IN}
              onPick={(openIn) => {
                setPref("openIn", openIn)
                toast.success(openIn === "peek" ? "Pages open in a side peek" : "Pages open full page")
              }}
            />
          </PropertyRow>
          <PropertyRow icon={TextSizeIcon} label="Text size" className={tileRowClass}>
            <ChoiceTiles
              label="Text size"
              value={prefs.textSize}
              choices={TEXT_SIZES}
              onPick={(textSize) => {
                setPref("textSize", textSize)
                toast.success(`Text size set to ${TEXT_SIZES.find((size) => size.key === textSize)?.label}`)
              }}
            />
          </PropertyRow>
          <PropertyRow icon={SpacingIcon} label="Table rows" className={tileRowClass}>
            <ChoiceTiles
              label="Table rows"
              value={prefs.rows}
              choices={ROWS}
              onPick={(rows) => {
                setPref("rows", rows)
                toast.success(rows === "compact" ? "Table rows are compact" : "Table rows are comfortable")
              }}
            />
          </PropertyRow>
          <PropertyRow icon={CalendarEventIcon} label="Dates">
            <DatesToggle
              value={prefs.dates}
              onPick={(dates) => {
                setPref("dates", dates)
                toast.success(dates === "relative" ? "Dates show how long ago" : "Dates show the day")
              }}
            />
          </PropertyRow>
          <PropertyRow icon={StartPageIcon} label="Start page">
            <SentencePicker
              label="Start page"
              value={prefs.startPage}
              options={START_PAGES}
              onPick={(startPage) => {
                setPref("startPage", startPage)
                toast.success(`Featul opens on ${START_PAGES.find((page) => page.key === startPage)?.label}`)
              }}
              className={propertyValueClass}
            />
          </PropertyRow>
          <PropertyRow
            icon={PauseIcon}
            label="Reduce motion"
            action={
              <Switch
                checked={prefs.reduceMotion}
                onCheckedChange={(reduceMotion) => {
                  setPref("reduceMotion", reduceMotion)
                  toast.success(reduceMotion ? "Animations are off" : "Animations are back on")
                }}
                aria-label="Reduce motion"
              />
            }
          >
            {prefs.reduceMotion ? (
              <span className={cn("truncate", propertyTextClass)}>Panels appear without sliding</span>
            ) : (
              <PropertyMuted>Follows your device</PropertyMuted>
            )}
          </PropertyRow>
        </PropertyList>
      </SectionCard>
    </section>
  )
}
