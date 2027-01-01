"use client";

import React from "react";
import SectionCard from "../global/SectionCard";
import SettingsEntry from "../global/entry";
import { ExportDialog } from "./ExportDialog";
import { exportCardConfigs, type DataCardAction } from "./cards/config";
import { Button } from "@featul/ui/components/button";
import SettingRow from "../global/row";
import { useSettingsPlain } from "../global/plain";

type Props = {
  slug: string;
};

export default function DataExportSection({ slug }: Props) {
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const context = React.useMemo(() => ({ allowProviderImports: false }), []);

  const onCardAction = React.useCallback((action: DataCardAction) => {
    if (action === "openExportDialog") {
      setDialogOpen(true);
    }
  }, []);

  const plain = useSettingsPlain();
  if (plain) {
    return (
      <>
        <SectionCard title="Export data">
          {exportCardConfigs.map((card) => (
            <SettingRow key={card.id} label={card.title} description={card.description(context)}>
              <Button
                type="button"
                variant="outline"
                disabled={Boolean(card.disabled)}
                onClick={() => onCardAction(card.action)}
              >
                {card.buttonLabel(context)}
              </Button>
            </SettingRow>
          ))}
        </SectionCard>
        <ExportDialog slug={slug} open={dialogOpen} onOpenChange={setDialogOpen} />
      </>
    );
  }

  return (
    <>
      <SectionCard title="Export data" contentClassName="py-0">
        <div className="-mx-5 [&>*]:px-5">
          {exportCardConfigs.map((card) => {
            const Icon = card.icon;
            return (
              <SettingsEntry
                key={card.id}
                icon={<Icon className={card.iconClassName} />}
                title={card.title}
                description={card.description(context)}
                onAction={() => onCardAction(card.action)}
                disabled={Boolean(card.disabled)}
              />
            );
          })}
        </div>
      </SectionCard>
      <ExportDialog
        slug={slug}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
      />
    </>
  );
}
