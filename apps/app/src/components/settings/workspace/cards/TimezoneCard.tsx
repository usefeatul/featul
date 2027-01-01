"use client";

import React, { useState } from "react";
import { cn } from "@featul/ui/lib/utils";
import { TimezoneIcon as Timezone } from "@/components/global/icons";
import { notion } from "@/components/requests/page/notion";
import { TimezoneSelectPanel } from "../../../wizard/TimezoneSelectPanel";
import { SettingsDialogShell } from "../../global/SettingsDialogShell";
import { PropertyRow, propertyValueClass } from "../../global/properties";
import { useWorkspaceTimezone } from "@/hooks/useWorkspaceTimezone";
import { friendlyTimezoneCity } from "@/lib/timezone";

/** "GMT+1", "GMT-5:30" and so on, for the timezone right now. */
function gmtOffset(timezone: string, now: Date) {
  try {
    const part = new Intl.DateTimeFormat("en-GB", { timeZone: timezone, timeZoneName: "shortOffset" })
      .formatToParts(now)
      .find((p) => p.type === "timeZoneName")?.value;
    if (!part) return "";
    return part === "GMT" ? "GMT+0" : part;
  } catch {
    return "";
  }
}

/** "12:55", the time right now in the workspace's timezone. */
function clockTime(timezone: string, now: Date) {
  try {
    return new Intl.DateTimeFormat(undefined, { timeZone: timezone, hour: "numeric", minute: "2-digit" }).format(now);
  } catch {
    return "";
  }
}

/** The time now, moving on each minute. */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  React.useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

type Props = {
  slug: string;
  initialTimezone?: string;
};

/** The workspace's timezone as a property: click it to pick another, with the time there on the right. */
export default function TimezoneProperty({ slug, initialTimezone }: Props) {
  const now = useNow();
  const [dialogOpen, setDialogOpen] = useState(false);
  const { timezone, updateTimezone } = useWorkspaceTimezone(slug, initialTimezone);

  const handleTimezoneChange = (newTimezone: string) => {
    if (newTimezone !== timezone) updateTimezone(newTimezone);
    setDialogOpen(false);
  };

  const offset = gmtOffset(timezone, now);
  const time = clockTime(timezone, now);
  return (
    <PropertyRow
      icon={Timezone}
      label="Timezone"
      action={time ? <span className={cn("text-[13px] tabular-nums", notion.faint)}>{time} now</span> : null}
    >
      <button
        type="button"
        onClick={() => setDialogOpen(true)}
        aria-haspopup="dialog"
        title="Charts, date ranges and timestamps use this"
        className={propertyValueClass}
      >
        <span className="truncate">
          {friendlyTimezoneCity(timezone)}
          {offset ? ` · ${offset}` : ""}
        </span>
      </button>
      <SettingsDialogShell
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="Change timezone"
        description="Charts, date ranges and timestamps use this. They update right away."
        icon={<Timezone className="size-5" />}
        width="wide"
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <TimezoneSelectPanel
          autoFocus
          value={timezone}
          onChange={handleTimezoneChange}
          now={now}
          className="h-full max-h-[min(58dvh,420px)]"
        />
      </SettingsDialogShell>
    </PropertyRow>
  );
}
