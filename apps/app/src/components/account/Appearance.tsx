"use client"

import React from "react"
import { useTheme } from "next-themes"
import { Popover, PopoverContent, PopoverList, PopoverListItem, PopoverTrigger } from "@featul/ui/components/popover"
import SectionCard from "@/components/settings/global/SectionCard"
import SettingRow from "@/components/settings/global/row"
import { plainGroupsClass, useSettingsPlain } from "@/components/settings/global/plain"

type ThemeOption = "light" | "dark" | "system"

const THEMES: Array<{ key: ThemeOption; label: string }> = [
  { key: "light", label: "Light" },
  { key: "dark", label: "Dark" },
  { key: "system", label: "Use system setting" },
]

/** How Featul looks for you: light, dark, or following your device. */
export default function Appearance() {
  const { theme = "system", setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  const plain = useSettingsPlain()
  React.useEffect(() => {
    setMounted(true)
  }, [])

  const themeLabel = THEMES.find((t) => t.key === theme)?.label ?? "Use system setting"

  return (
    <section className={plain ? plainGroupsClass : "mx-auto flex w-full max-w-4xl flex-col gap-8"}>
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
        </div>
      </SectionCard>
    </section>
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
