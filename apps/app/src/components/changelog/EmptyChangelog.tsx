"use client";

import React from "react";
import Link from "next/link";
import { Button } from "@featul/ui/components/button";
import { EmptyState } from "@featul/ui/components/empty-state";
import { Plus } from "@/components/global/icons";

interface EmptyChangelogProps {
  workspaceSlug?: string;
}

export default function EmptyChangelog({ workspaceSlug }: EmptyChangelogProps) {
  return (
    <div data-page-empty className="flex flex-1 items-center justify-center">
      <EmptyState
        className="py-12"
        illustration="announcements"
        title="No changelogs yet"
        description="Publish your first changelog to tell users about new features and improvements."
      >
        {workspaceSlug ? (
          <Button variant="default" asChild className="px-5">
            <Link href={`/workspaces/${workspaceSlug}/changelog/new`}>
              <Plus className="mr-2 h-4 w-4" />
              Create Entry
            </Link>
          </Button>
        ) : null}
      </EmptyState>
    </div>
  );
}
