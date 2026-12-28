"use client";

import React from "react";
import Link from "next/link";
import { Button } from "@featul/ui/components/button";
import { EmptyState } from "@featul/ui/components/empty-state";
import { Plus, SparklesIcon } from "@/components/global/icons";
import { CollectionDialog } from "./CollectionDialog";
import { openHelpImport } from "./HelpImport";

export function EmptyHelpCenter({ workspaceSlug }: { workspaceSlug: string }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div data-page-empty className="flex flex-1 items-center justify-center">
      <EmptyState
        className="py-12"
        illustration="articles"
        title="No help articles yet"
        description="Group answers into collections, then write the articles your users keep asking for."
      >
        <Button className="px-4" onClick={openHelpImport}>
          <SparklesIcon className="mr-2 size-4" />
          Draft from your website
        </Button>
        <Button variant="card" className="px-4" onClick={() => setOpen(true)}>
          New collection
        </Button>
        <Button asChild variant="card" className="px-4">
          <Link href={`/workspaces/${workspaceSlug}/help/new`}>
            <Plus className="mr-2 size-4" />
            Write an article
          </Link>
        </Button>
      </EmptyState>
      <CollectionDialog open={open} onOpenChange={setOpen} workspaceSlug={workspaceSlug} />
    </div>
  );
}
