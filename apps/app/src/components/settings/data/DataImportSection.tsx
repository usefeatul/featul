"use client";

import React from "react";
import SectionCard from "../global/SectionCard";
import SettingsEntry from "../global/entry";
import { isDataImportsAllowed } from "@/lib/plan";
import { ImportDialog } from "./ImportDialog";
import { importCardConfigs, type DataCardAction } from "./cards/config";
import { ProviderImportDialog, type ImportProvider } from "./ProviderImportDialog";
import { useSettingsPlain } from "../global/plain";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import { PlainDataRow } from "./plain";
import { PlanLockGhost } from "../global/empty";
import type { ImportCounts, ImportSource } from "@/lib/workspace";

const PROVIDER_ACTIONS: Partial<Record<DataCardAction, ImportProvider>> = {
  openCannyImport: "canny",
  openNoltImport: "nolt",
  openProductBoardImport: "productboard",
};

/** The window's import rows: the place each card imports from, and what it brings. */
const PLAIN_SOURCES: Record<string, { source: ImportSource; label: string; hint: string }> = {
  "import-csv": { source: "csv", label: "CSV file", hint: "Requests, boards and people" },
  "import-canny": { source: "canny", label: "Canny", hint: "Posts, votes and comments" },
  "import-productboard": { source: "productboard", label: "ProductBoard", hint: "Features and statuses" },
  "import-nolt": { source: "nolt", label: "Nolt", hint: "Ideas and votes" },
};

type Props = {
  slug: string;
  plan?: string;
  counts?: ImportCounts;
};

export default function DataImportSection({ slug, plan, counts }: Props) {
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
    // Sources already used come first, the most requests first, like the usage rows.
    // Free plan (Paper "Data B · Lock ghost"): CSV stays, the tool imports become the lock ghost.
    const rows = importCardConfigs
      .filter((card) => allowProviderImports || !card.disabled?.(context))
      .map((card, index) => {
        const meta = PLAIN_SOURCES[card.id];
        return { card, index, meta, count: meta ? counts?.bySource[meta.source] ?? 0 : 0 };
      })
      .sort((a, b) => b.count - a.count || a.index - b.index);
    return (
      <>
        <SectionCard title="Import">
          <div className="flex flex-col">
            {rows.map(({ card, meta, count }) => {
              const Icon = card.icon;
              const disabled = Boolean(card.disabled?.(context));
              return (
                <PlainDataRow
                  key={card.id}
                  icon={<Icon className={card.id === "import-csv" ? cn("size-4", notion.icon) : "size-4"} />}
                  label={meta?.label ?? card.title}
                  count={counts ? count : undefined}
                  hint={meta?.hint ?? ""}
                  action={count > 0 ? "Import again" : "Import"}
                  locked={disabled ? "Paid plans" : undefined}
                  onClick={() => onCardAction(card.action)}
                />
              );
            })}
          </div>
          {allowProviderImports ? null : (
            <PlanLockGhost
              slug={slug}
              plan={plan}
              kind="import"
              label="Imports from other tools"
              title="Moving from another tool comes with Starter"
              line="Bring your requests and votes over from Canny, ProductBoard or Nolt."
            />
          )}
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
