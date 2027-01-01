"use client";

import React from "react";
import SectionCard from "../global/SectionCard";
import SettingsEntry from "../global/entry";
import { ExportDialog } from "./ExportDialog";
import { exportCardConfigs, type DataCardAction } from "./cards/config";
import { useSettingsPlain } from "../global/plain";
import { ExportTileIcon, PlainDataRow } from "./plain";

type Props = {
  slug: string;
  /** Requests in the workspace, for the window's export row. */
  total?: number;
};

export default function DataExportSection({ slug, total }: Props) {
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
        <SectionCard title="Export">
          <PlainDataRow
            icon={<ExportTileIcon />}
            label="Everything as a CSV file"
            hint={
              typeof total === "number"
                ? `${total === 0 ? "No" : total.toLocaleString()} ${total === 1 ? "request" : "requests"}`
                : "Requests, votes and authors"
            }
            action="Export"
            onClick={() => setDialogOpen(true)}
          />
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
