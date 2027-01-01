"use client";

import React from "react";
import SectionCard from "../global/SectionCard";
import SettingsEntry from "../global/entry";
import { isDataImportsAllowed } from "@/lib/plan";
import { ImportDialog } from "./ImportDialog";
import { importCardConfigs, type DataCardAction } from "./cards/config";
import { ProviderImportDialog, type ImportProvider } from "./ProviderImportDialog";
import { Button } from "@featul/ui/components/button";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import SettingRow from "../global/row";
import { useSettingsPlain } from "../global/plain";

const PROVIDER_ACTIONS: Partial<Record<DataCardAction, ImportProvider>> = {
  openCannyImport: "canny",
  openNoltImport: "nolt",
  openProductBoardImport: "productboard",
};

type Props = {
  slug: string;
  plan?: string;
};

export default function DataImportSection({ slug, plan }: Props) {
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [provider, setProvider] = React.useState<ImportProvider | null>(null);
  const allowProviderImports = isDataImportsAllowed(plan ?? "free");
  const context = React.useMemo(
    () => ({ allowProviderImports }),
    [allowProviderImports],
  );

  const onCardAction = React.useCallback((action: DataCardAction) => {
    if (action === "openImportDialog") {
      setDialogOpen(true);
      return;
    }
    const next = PROVIDER_ACTIONS[action];
    if (next) setProvider(next);
  }, []);

  const plain = useSettingsPlain();
  const dialogs = (
    <>
      <ImportDialog
        slug={slug}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
      />
      <ProviderImportDialog
        slug={slug}
        provider={provider}
        onOpenChange={(open) => {
          if (!open) setProvider(null);
        }}
      />
    </>
  );

  if (plain) {
    // The window says "paid plans" once, beside the heading, so each row keeps
    // its plain description.
    const full = { allowProviderImports: true };
    return (
      <>
        <SectionCard
          title="Import feedback"
          meta={allowProviderImports ? undefined : "Canny, ProductBoard and Nolt on paid plans"}
        >
          {importCardConfigs.map((card) => {
            const disabled = Boolean(card.disabled?.(context));
            return (
              <SettingRow key={card.id} label={card.title} description={card.description(full)}>
                {disabled ? (
                  <span className={cn("text-[13px]", notion.faint)}>Paid plans</span>
                ) : (
                  <Button type="button" variant="outline" onClick={() => onCardAction(card.action)}>
                    {card.buttonLabel(context)}
                  </Button>
                )}
              </SettingRow>
            );
          })}
        </SectionCard>
        {dialogs}
      </>
    );
  }

  return (
    <>
      <SectionCard title="Import feedback" contentClassName="py-0">
        <div className="-mx-5 [&>*]:px-5">
          {importCardConfigs.map((card) => {
            const Icon = card.icon;
            return (
              <SettingsEntry
                key={card.id}
                icon={<Icon className={card.iconClassName} />}
                title={card.title}
                description={card.description(context)}
                onAction={() => onCardAction(card.action)}
                disabled={Boolean(card.disabled?.(context))}
              >
                <span className="rounded-md bg-muted px-2 py-1 text-xs whitespace-nowrap">
                  {card.buttonLabel(context)}
                </span>
              </SettingsEntry>
            );
          })}
        </div>
      </SectionCard>
      {dialogs}
    </>
  );
}
