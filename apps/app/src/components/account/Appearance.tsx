"use client"

import React from "react"
import { useTheme } from "next-themes"
import { cn } from "@featul/ui/lib/utils"
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover"
import SectionCard from "@/components/settings/global/SectionCard"
import SettingRow from "@/components/settings/global/row"
import { useDashboardDesign } from "@/components/providers/DashboardDesign"
import type { DashboardDesign } from "@/lib/dashboard/design"
import { readSettingsMode, writeSettingsMode, type SettingsMode } from "@/lib/settings/window"
import { plainGroupsClass, useSettingsPlain } from "@/components/settings/global/plain"

type ThemeOption = "light" | "dark" | "system"

const THEMES: Array<{ key: ThemeOption; label: string }> = [
  { key: "light", label: "Light" },
  { key: "dark", label: "Dark" },
  { key: "system", label: "Use system setting" },
]

const MODES: Array<{ key: SettingsMode; label: string }> = [
  { key: "window", label: "Window" },
  { key: "page", label: "Full page" },
]

/** How Featul looks for you: the dashboard you work in, the theme, and where settings open. */
export default function Appearance() {
  const { design, setDesign } = useDashboardDesign()
  const { theme = "system", setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  const plain = useSettingsPlain()
  const [mode, setMode] = React.useState<SettingsMode>("window")
  React.useEffect(() => {
    setMounted(true)
    setMode(readSettingsMode())
  }, [])

  const themeLabel = THEMES.find((t) => t.key === theme)?.label ?? "Use system setting"

  return (
    <section className={plain ? plainGroupsClass : "mx-auto flex w-full max-w-4xl flex-col gap-8"}>
      <SectionCard title="Interface" description="Pick the dashboard you like working in. You can switch back any time.">
        <div role="radiogroup" aria-label="Interface" className={cn("grid gap-4 sm:grid-cols-2", plain && "pt-2")}>
          <InterfaceChoice
            value="new"
            current={design}
            onPick={setDesign}
            label="New"
            description="Tables, side peek and pages, like Notion."
            preview={<NewPreview />}
          />
          <InterfaceChoice
            value="classic"
            current={design}
            onPick={setDesign}
            label="Classic"
            description="The dashboard from before the redesign."
            preview={<ClassicPreview />}
          />
        </div>
      </SectionCard>

      <SectionCard title="Display">
        <div className={plain ? undefined : "-mx-5 -my-4 [&>*]:px-5"}>
          <SettingRow label="Theme" description="Light, dark, or follow your device.">
            <MenuPicker
              label="Theme"
              value={mounted ? themeLabel : ""}
              options={THEMES}
              current={theme as ThemeOption}
              onPick={(key) => setTheme(key)}
            />
          </SettingRow>
          {design === "new" ? (
            <SettingRow
              label="Open settings in"
              description="A window over your page, or a full page with its own sidebar. Phones always use the full page."
            >
              <MenuPicker
                label="Open settings in"
                value={MODES.find((m) => m.key === mode)?.label ?? "Window"}
                options={MODES}
                current={mode}
                onPick={(key) => {
                  setMode(key)
                  writeSettingsMode(key)
                }}
              />
            </SettingRow>
          ) : null}
        </div>
      </SectionCard>
    </section>
  )
}

function InterfaceChoice({
  value,
  current,
  onPick,
  label,
  description,
  preview,
}: {
  value: DashboardDesign
  current: DashboardDesign
  onPick: (design: DashboardDesign) => void
  label: string
  description: string
  preview: React.ReactNode
}) {
  const selected = value === current
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={() => {
        if (!selected) onPick(value)
      }}
      className="group flex cursor-pointer flex-col gap-2.5 text-left outline-none"
    >
      <div
        className={cn(
          "h-[172px] overflow-hidden rounded-[10px] transition-shadow",
          selected
            ? "shadow-[0_0_0_2px_#2383E2]"
            : "shadow-[0_0_0_1px_rgba(55,53,47,0.12)] group-hover:shadow-[0_0_0_1px_rgba(55,53,47,0.28)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.09)] dark:group-hover:shadow-[0_0_0_1px_rgba(255,255,255,0.2)]",
          "group-focus-visible:shadow-[0_0_0_2px_#2383E2]",
        )}
        aria-hidden
      >
        {preview}
      </div>
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className={cn(
            "flex size-4 shrink-0 items-center justify-center rounded-full",
            selected ? "bg-[#2383E2]" : "shadow-[inset_0_0_0_1.5px_rgba(55,53,47,0.3)] dark:shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.3)]",
          )}
        >
          {selected ? (
            <svg width="10" height="10" viewBox="0 0 24 24">
              <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#FFFFFF" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : null}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="text-sm font-medium text-foreground">{label}</span>
          <span className="text-[13px] text-muted-foreground">{description}</span>
        </span>
      </div>
    </button>
  )
}

/** A plain menu of choices behind the current value, like the request page's pickers. */
function MenuPicker<K extends string>({
  label,
  value,
  options,
  current,
  onPick,
}: {
  label: string
  value: string
  options: Array<{ key: K; label: string }>
  current: K
  onPick: (key: K) => void
}) {
  const [open, setOpen] = React.useState(false)
  const plain = useSettingsPlain()
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className={
            plain
              ? // Window: the same 30px bordered shape as its buttons, like the timezone picker in the mock.
                "flex h-[30px] min-w-16 cursor-pointer items-center justify-end gap-1.5 rounded-[8px] border border-[#e9e9e7] bg-white px-2.5 text-[13px] font-medium text-[#37352f] hover:bg-[#f7f7f5] dark:border-white/[0.08] dark:bg-white/[0.055] dark:text-[#e6e6e6] dark:hover:bg-white/[0.085]"
              : "flex h-7 min-w-16 cursor-pointer items-center justify-end gap-1.5 rounded-[5px] px-2 text-sm text-foreground hover:bg-[#37352F]/[0.06] dark:hover:bg-white/[0.055]"
          }
        >
          {value}
          <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" className="text-muted-foreground">
            <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.5" />
          </svg>
        </button>
      </PopoverTrigger>
      <PopoverContent list align="end" className="w-fit min-w-0">
        <PopoverList>
          {options.map((option) => (
            <PopoverListItem
              key={option.key}
              role="menuitemradio"
              aria-checked={option.key === current}
              onClick={() => {
                onPick(option.key)
                setOpen(false)
              }}
            >
              {option.label}
              {option.key === current ? <span className="ml-auto pl-3 text-xs">✓</span> : null}
            </PopoverListItem>
          ))}
        </PopoverList>
      </PopoverContent>
    </Popover>
  )
}

const bar = "rounded-[3px] bg-[#E3E2E0] dark:bg-[#3A3A3A]"

/** Status chip colours in the preview table: planned, in progress, completed, review. */
const PREVIEW_CHIPS = [
  "bg-[#E8DEEE] dark:bg-[#3B2F4F]",
  "bg-[#FBF3DB] dark:bg-[#4A3A1A]",
  "bg-[#DBEDDB] dark:bg-[#243D30]",
  "bg-[#D3E5EF] dark:bg-[#1F3445]",
]

/** The new dashboard in miniature: sidebar, a table with status chips, a side peek. */
function NewPreview() {
  return (
    <div className="flex h-full bg-white dark:bg-[#141414]">
      <div className="flex w-[78px] flex-col gap-[7px] bg-[#F7F7F5] px-2.5 py-3 dark:bg-[#202020]">
        <div className="flex items-center gap-[5px]">
          <div className="size-2.5 rounded-[3px] bg-[#3E7BD6]" />
          <div className={cn(bar, "h-[5px] w-[30px] bg-[#D3D1CB] dark:bg-[#5A5A5A]")} />
        </div>
        {[50, 42, 46, 38].map((w) => (
          <div key={w} className={cn(bar, "h-[5px]")} style={{ width: w }} />
        ))}
      </div>
      <div className="flex flex-1 flex-col gap-2 px-3 py-4">
        <div className={cn(bar, "h-2 w-[70px] bg-[#C7C6C4] dark:bg-[#6F6F6F]")} />
        {PREVIEW_CHIPS.map((chip, i) => (
          <div key={chip} className={cn("flex items-center gap-1.5", i === 0 && "pt-1")}>
            <div className={cn(bar, "h-[5px] flex-1")} />
            <div className={cn("h-2 w-[22px] rounded-full", chip)} />
          </div>
        ))}
      </div>
      <div className="flex w-[70px] flex-col gap-1.5 border-l border-[#E9E9E7] bg-[#F7F7F5] px-2 py-4 dark:border-[#2E2E2E] dark:bg-[#202020]">
        <div className={cn(bar, "h-[7px] w-[46px] bg-[#C7C6C4] dark:bg-[#6F6F6F]")} />
        {[40, 44, 36].map((w) => (
          <div key={w} className={cn(bar, "h-1")} style={{ width: w }} />
        ))}
      </div>
    </div>
  )
}

/** The classic dashboard in miniature: a top bar and a list of bordered request cards. */
function ClassicPreview() {
  return (
    <div className="flex h-full bg-[#FBFBFA] dark:bg-[#1C1C1C]">
      <div className="flex w-[78px] flex-col gap-[7px] border-r border-[#E9E9E7] px-2.5 py-3 dark:border-[#2E2E2E]">
        <div className="flex items-center gap-[5px]">
          <div className="size-2.5 rounded-[3px] bg-[#3E7BD6]" />
          <div className={cn(bar, "h-[5px] w-[30px] bg-[#D3D1CB] dark:bg-[#5A5A5A]")} />
        </div>
        {[50, 42, 46].map((w) => (
          <div key={w} className={cn(bar, "h-[5px]")} style={{ width: w }} />
        ))}
        <div className="flex-1" />
        <div className="h-[26px] rounded-[5px] bg-[#EFEFED] dark:bg-[#2A2A2A]" />
      </div>
      <div className="flex flex-1 flex-col">
        <div className="flex h-[22px] items-center gap-[5px] border-b border-[#E9E9E7] px-2.5 dark:border-[#2E2E2E]">
          <div className={cn(bar, "h-1 w-6")} />
          <div className={cn(bar, "h-1 w-[30px]")} />
        </div>
        <div className="flex flex-col gap-1.5 p-2.5">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="flex h-[26px] items-center gap-1.5 rounded-md bg-white px-2 shadow-[inset_0_0_0_1px_rgba(55,53,47,0.1)] dark:bg-[#242424] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)]"
            >
              <div className="h-3.5 w-3 rounded-[3px] bg-[#EFEFED] dark:bg-[#333333]" />
              <div className={cn(bar, "h-[5px] flex-1")} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
