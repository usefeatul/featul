"use client";

import { DotsIcon } from "@/components/requests/page/icons";

import { TagDot } from "@/components/global/tag";
import React from "react";
import { useQuery, type QueryKey } from "@tanstack/react-query";
import { MoreVertical } from "@/components/global/icons";
import { toast } from "sonner";
import {
  Popover,
  PopoverContent,
  PopoverList,
  PopoverListItem,
  PopoverTrigger,
} from "@featul/ui/components/popover";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@featul/ui/components/table";
import { LoadingButton } from "@/components/global/LoadingButton";
import { TagNameDialog } from "@/components/settings/global/TagNameDialog";
import { getPlanLimits, normalizePlan } from "@/lib/plan";
import SectionCard from "../global/SectionCard";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { Button } from "@featul/ui/components/button";
import { cn } from "@featul/ui/lib/utils";
import { notion } from "@/components/requests/page/notion";
import { PlainEmptyTable, type SettingsEmptyKind } from "./empty";
import { PlainMore, PlainTable, plainRowActionsClass, plainTableRowClass, useSettingsPlain } from "./plain";

/** How many tags the window shows before "N more". */
const PLAIN_VISIBLE = 7;

function planName(plan?: string) {
  const name = normalizePlan(plan || "free");
  return name.charAt(0).toUpperCase() + name.slice(1);
}

type ManagedTag = {
  id: string;
  name: string;
  /** Feedback tags count the requests that carry them. */
  postCount?: number;
};

type MutationResponse = {
  ok: boolean;
  json: () => Promise<unknown>;
};

type TagManagerSectionProps<T extends ManagedTag> = {
  queryKey: QueryKey;
  initialTags?: T[];
  loadTags: () => Promise<T[]>;
  createTag: (name: string) => Promise<MutationResponse>;
  deleteTag: (tag: T) => Promise<MutationResponse>;
  plan?: string;
  limitKey: "maxTags" | "maxChangelogTags";
  limitReachedMessage: (limit: number) => string;
  title: string;
  description: string;
  emptyLabel?: string;
  /** Settings window: one line under the empty state's title. */
  emptyLine?: string;
  /** Settings window: the glyph on the empty state's icon. */
  emptyKind?: SettingsEmptyKind;
  createButtonLabel: string;
  createDialogTitle: string;
  createDialogDescription: string;
  createActionLabel: string;
  createLoadingLabel: string;
  renderPlanNotice: (tagCount: number) => React.ReactNode;
};

type ErrorResponse = {
  message?: string;
};

async function assertOk(response: MutationResponse, fallbackMessage: string) {
  if (response.ok) {
    return;
  }

  const error = (await response
    .json()
    .catch(() => null)) as ErrorResponse | null;
  throw new Error(error?.message || fallbackMessage);
}

export function TagManagerSection<T extends ManagedTag>({
  queryKey,
  initialTags,
  loadTags,
  createTag,
  deleteTag,
  plan,
  limitKey,
  limitReachedMessage,
  title,
  description,
  emptyLabel = "No tags yet",
  emptyLine = "Tags sort requests by theme, like Mobile or Billing.",
  emptyKind = "tag",
  createButtonLabel,
  createDialogTitle,
  createDialogDescription,
  createActionLabel,
  createLoadingLabel,
  renderPlanNotice,
}: TagManagerSectionProps<T>) {
  const {
    data: tags = [],
    isLoading,
    refetch,
  } = useQuery<T[]>({
    queryKey,
    queryFn: loadTags,
    initialData: Array.isArray(initialTags) ? initialTags : undefined,
    staleTime: 300000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
  });

  const [actionOpenId, setActionOpenId] = React.useState<string | null>(null);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [creating, setCreating] = React.useState(false);
  const limits = React.useMemo(
    () => getPlanLimits(normalizePlan(plan || "free")),
    [plan],
  );
  const limit = limits[limitKey];
  const hasReachedLimit = typeof limit === "number" && tags.length >= limit;

  const plain = useSettingsPlain();
  const [showAll, setShowAll] = React.useState(false);

  const showLimitReached = () => {
    toast.error(
      typeof limit === "number" ? limitReachedMessage(limit) : "Limit reached",
    );
  };

  const handleDelete = async (tag: T) => {
    setActionOpenId(null);

    try {
      await assertOk(await deleteTag(tag), "Delete failed");
      toast.success("Tag deleted");
      await refetch();
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to delete tag";
      toast.error(message);
    }
  };

  const handleCreate = async (name: string) => {
    const trimmedName = String(name || "").trim();
    if (!trimmedName) return;
    if (hasReachedLimit) {
      showLimitReached();
      return;
    }

    try {
      setCreating(true);
      await assertOk(await createTag(trimmedName), "Create failed");
      toast.success("Tag created");
      setCreateOpen(false);
      await refetch();
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to create tag";
      toast.error(message);
    } finally {
      setCreating(false);
    }
  };

  const createDialog = (
    <TagNameDialog
      open={createOpen}
      onOpenChange={setCreateOpen}
      onSave={handleCreate}
      saving={creating}
      title={createDialogTitle}
      description={createDialogDescription}
      actionLabel={createActionLabel}
      loadingLabel={createLoadingLabel}
      disableWhenEmpty
    />
  );

  if (plain) {
    // Window (Paper A2 · Rows): the plan's limit sits beside the heading, tags are
    // quiet rows, and each row's menu shows on hover.
    const visible = showAll ? tags : tags.slice(0, PLAIN_VISIBLE);
    const hidden = tags.length - visible.length;
    const hasCounts = tags.some((tag) => typeof tag.postCount === "number");
    return (
      <SectionCard
        title={title}
        description={description}
        meta={
          typeof limit === "number"
            ? `${tags.length} of ${limit} on ${planName(plan)}`
            : tags.length > 0
              ? `${tags.length}`
              : undefined
        }
        action={
          <Button type="button" onClick={() => (hasReachedLimit ? showLimitReached() : setCreateOpen(true))}>
            {createButtonLabel}
          </Button>
        }
      >
        {tags.length === 0 && !isLoading ? (
          <PlainEmptyTable
            kind={emptyKind}
            label={title}
            head={
              <>
                <span className="flex-1">Name</span>
                {hasCounts ? <span className="w-24 shrink-0 text-right">Requests</span> : null}
                <span aria-hidden className="w-7 shrink-0" />
              </>
            }
            title={emptyLabel}
            line={emptyLine}
            action={{ label: createButtonLabel, onClick: () => setCreateOpen(true) }}
          />
        ) : (
          <PlainTable
            label={title}
            head={
              <>
                <span className="flex-1">Name</span>
                {hasCounts ? <span className="w-24 shrink-0 text-right">Requests</span> : null}
                <span aria-hidden className="w-7 shrink-0" />
              </>
            }
            footer={hidden > 0 || showAll ? <PlainMore hidden={hidden} open={showAll} onToggle={() => setShowAll((v) => !v)} /> : null}
          >
            {visible.map((tag) => (
              <div key={tag.id} role="row" className={plainTableRowClass}>
                <span role="cell" className="flex min-w-0 flex-1 items-center gap-2.5">
                  <TagDot className="size-[7px]" />
                  <span className="truncate font-medium">{tag.name}</span>
                </span>
                {hasCounts ? (
                  <span role="cell" className={cn("w-24 shrink-0 text-right text-xs tabular-nums", notion.label)}>
                    {tag.postCount ? tag.postCount : "None"}
                  </span>
                ) : null}
                <span role="cell" className={cn("w-7 justify-end", plainRowActionsClass)}>
                  <Popover
                    open={actionOpenId === tag.id}
                    onOpenChange={(open) => setActionOpenId(open ? String(tag.id) : null)}
                  >
                    <ActionTooltip label="More actions">
                      <PopoverTrigger asChild>
                        <Button type="button" variant="nav" size="icon-sm" aria-label={`Actions for ${tag.name}`}>
                          <DotsIcon className="size-4" />
                        </Button>
                      </PopoverTrigger>
                    </ActionTooltip>
                    <PopoverContent list align="end" className="min-w-0 w-fit">
                      <PopoverList>
                        <PopoverListItem role="menuitem" onClick={() => void handleDelete(tag)}>
                          <span className="text-sm text-red-500">Delete</span>
                        </PopoverListItem>
                      </PopoverList>
                    </PopoverContent>
                  </Popover>
                </span>
              </div>
            ))}
          </PlainTable>
        )}
        {createDialog}
      </SectionCard>
    );
  }

  return (
    <div className="space-y-4">
      <SectionCard
        title={title}
        description={description}
        action={
          <LoadingButton type="button" onClick={() => setCreateOpen(true)}>
            {createButtonLabel}
          </LoadingButton>
        }
      >
        <Table variant="settings" containerClassName="-mx-5 w-[calc(100%+2.5rem)]">
          <TableHeader>
            <TableRow>
              <TableHead className="px-4">Tag</TableHead>
              <TableHead className="w-14 px-2 text-right" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {tags.length === 0 && !isLoading ? (
              <TableRow>
                <TableCell colSpan={2} className="px-4 py-8 text-accent">
                  {emptyLabel}
                </TableCell>
              </TableRow>
            ) : (
              tags.map((tag) => (
                <TableRow key={tag.id}>
                  <TableCell className="px-4">
                    <span className="inline-flex min-w-0 items-center gap-2.5">
                      <TagDot className="size-2.5" />
                      <span className="truncate font-medium">{tag.name}</span>
                    </span>
                  </TableCell>
                  <TableCell className="px-2 text-right">
                    <Popover
                      open={actionOpenId === tag.id}
                      onOpenChange={(open) =>
                        setActionOpenId(open ? String(tag.id) : null)
                      }
                    >
                      <ActionTooltip label="More actions">
                        <PopoverTrigger asChild>
                          <LoadingButton
                            type="button"
                            variant="nav"
                            size="icon-sm"
                            aria-label={`Actions for ${tag.name}`}
                            className="ml-auto"
                          >
                            <MoreVertical className="size-4 opacity-70" />
                          </LoadingButton>
                        </PopoverTrigger>
                      </ActionTooltip>
                      <PopoverContent list className="min-w-0 w-fit">
                        <PopoverList>
                          <PopoverListItem
                            role="menuitem"
                            onClick={() => void handleDelete(tag)}
                          >
                            <span className="text-sm text-red-500">Delete</span>
                          </PopoverListItem>
                        </PopoverList>
                      </PopoverContent>
                    </Popover>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        {createDialog}
      </SectionCard>
      {renderPlanNotice(tags.length)}
    </div>
  );
}
