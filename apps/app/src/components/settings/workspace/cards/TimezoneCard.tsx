"use client";

import React, { useState } from "react";
import SettingsCard from "../../../global/SettingsCard";
import { TimezoneIcon as Timezone } from "@/components/global/icons";
import { TimezoneSelectPanel } from "../../../wizard/TimezoneSelectPanel";
import { SettingsDialogShell } from "../../global/SettingsDialogShell";
import { useWorkspaceTimezone } from "@/hooks/useWorkspaceTimezone";
import { friendlyTimezoneCity } from "@/lib/timezone";
import { Button } from "@featul/ui/components/button";
import SectionCard from "../../global/SectionCard";
import SettingRow from "../../global/row";
import { useSettingsPlain } from "../../global/plain";
import { DropdownIcon } from "@/components/global/icons";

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

type Props = {
  slug: string;
  initialTimezone?: string;
};

export default function TimezoneCard({ slug, initialTimezone }: Props) {
  const [now] = useState(new Date());
  const [dialogOpen, setDialogOpen] = useState(false);
  const { timezone, updateTimezone } = useWorkspaceTimezone(
    slug,
    initialTimezone,
  );

  const handleTimezoneChange = (newTimezone: string) => {
    if (newTimezone === timezone) {
      setDialogOpen(false);
      return;
    }
    updateTimezone(newTimezone);
    setDialogOpen(false);
  };

  const plain = useSettingsPlain();
  const dialog = (
    <SettingsDialogShell
      open={dialogOpen}
      onOpenChange={setDialogOpen}
      title="Change timezone"
      description="Search and pick a timezone. Timestamps update right away."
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
  );

  if (plain) {
    const offset = gmtOffset(timezone, now);
    return (
      <SectionCard title="General">
        <SettingRow label="Timezone" description="Charts, date ranges and timestamps use this.">
          <Button variant="card" onClick={() => setDialogOpen(true)} aria-haspopup="dialog">
            {friendlyTimezoneCity(timezone)}
            {offset ? ` · ${offset}` : ""}
            <DropdownIcon className="size-3 opacity-60" />
          </Button>
        </SettingRow>
        {dialog}
      </SectionCard>
    );
  }

  return (
    <div className="h-full">
      <SettingsCard
        icon={<Timezone className="size-5 text-primary" />}
        title="Timezone"
        description={
          <span className="break-words">
            Current timezone:{" "}
            <span className="font-semibold text-foreground">
              {friendlyTimezoneCity(timezone)}
            </span>
            . All workspace graphs, ranges and timestamps will be matched to
            this timezone.
          </span>
        }
        buttonLabel="Change"
        onAction={() => setDialogOpen(true)}
      />

      {dialog}
    </div>
  );
}
