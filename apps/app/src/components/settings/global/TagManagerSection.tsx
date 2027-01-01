"use client";


import { TagDot } from "@/components/global/tag";
import React from "react";
import { useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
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
import { PlainEmptyTable, type SettingsEmptyKind } from "./empty";
import { LockedAddRow, countLocked } from "./locks";
import Pricing from "@/components/sidebar/pricing";
import { PlainCellMenu, PlainDangerItem, PlainMore, PlainTable, plainTableRowClass, useSettingsPlain } from "./plain";

/** How many tags the window shows before "N more". */
const PLAIN_VISIBLE = 7;

function planName(plan?: string) {
  const name = normalizePlan(plan || "free");
  return name.charAt(0).toUpperCase() + name.slice(1);
}

type ManagedTag = {
  id: string;
  name: string;
  /** How many requests or updates carry the tag. */
  postCount?: number;
};

type MutationResponse = {
  ok: boolean;
  json: () => Promise<unknown>;
};

type TagManagerSectionProps<T extends ManagedTag> = {
  queryKey: QueryKey;
  /** Other caches that list these tags (the request pickers), refreshed after a change. */
  relatedQueryKeys?: QueryKey[];
  initialTags?: T[];
  loadTags: () => Promise<T[]>;
  createTag: (name: string) => Promise<MutationResponse>;
  deleteTag: (tag: T) => Promise<MutationResponse>;
  plan?: string;
  /** The workspace, for the plans when the tags are full. */
  workspaceSlug?: string;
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
  relatedQueryKeys,
  initialTags,
  loadTags,
  createTag,
  deleteTag,
  plan,
  workspaceSlug,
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

  const queryClient = useQueryClient();
  const refreshAll = async () => {
    for (const key of relatedQueryKeys ?? []) void queryClient.invalidateQueries({ queryKey: key });
    await refetch();
  };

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
  const locked = Boolean(workspaceSlug) && countLocked(plan, limitKey, tags.length);
  const [plansOpen, setPlansOpen] = React.useState(false);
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
      await refreshAll();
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
      await refreshAll();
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
    const hasCounts = tags.some((tag) => typeof tag.postCount === "number");
    const deleteItem = (tag: T) => (
      <PlainDangerItem
        onClick={() => {
          setActionOpenId(null);
          void handleDelete(tag);
        }}
      >
        Delete tag
      </PlainDangerItem>
    );
    // Window (Paper A2 · Rows): the plan's limit sits beside the heading, tags are
    // quiet rows, and each row's menu shows on hover.
    const visible = showAll ? tags : tags.slice(0, PLAIN_VISIBLE);
    const hidden = tags.length - visible.length;
    // Full on this plan: the table ends in a faded "New tag" row that opens the plans.
    const lockRow =
      locked && workspaceSlug ? (
        <LockedAddRow
          slug={workspaceSlug}
          plan={plan}
          countKey={limitKey}
          count={tags.length}
          noun="tags"
          note="Delete one you don't use to make room."
        >
          {createButtonLabel}
        </LockedAddRow>
      ) : null;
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
          <Button
            type="button"
            onClick={() => (locked ? setPlansOpen(true) : hasReachedLimit ? showLimitReached() : setCreateOpen(true))}
          >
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
                {hasCounts ? <span className="w-24 shrink-0 pr-4 text-right">Requests</span> : null}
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
                {hasCounts ? <span className="w-24 shrink-0 pr-4 text-right">Requests</span> : null}
              </>
            }
            footer={hidden > 0 || showAll ? <PlainMore hidden={hidden} open={showAll} onToggle={() => setShowAll((v) => !v)} /> : null}
          >
            {visible.map((tag) => (
              <div key={tag.id} role="row" className={plainTableRowClass}>
                {hasCounts ? (
                  <>
                    <span role="cell" className="flex min-w-0 flex-1 items-center gap-2.5">
                      <TagDot className="size-[7px]" />
                      <span className="truncate font-medium">{tag.name}</span>
                    </span>
                    <PlainCellMenu
                      className="w-24"
                      value={<span className="tabular-nums">{tag.postCount ? tag.postCount : "None"}</span>}
                      label={`${tag.name} actions`}
                      open={actionOpenId === tag.id}
                      onOpenChange={(open) => setActionOpenId(open ? String(tag.id) : null)}
                    >
                      {deleteItem(tag)}
                    </PlainCellMenu>
                  </>
                ) : (
                  <PlainCellMenu
                    start
                    value={
                      <span className="flex min-w-0 items-center gap-2.5">
                        <TagDot className="size-[7px]" />
                        <span className="truncate font-medium">{tag.name}</span>
                      </span>
                    }
                    label={`${tag.name} actions`}
                    open={actionOpenId === tag.id}
                    onOpenChange={(open) => setActionOpenId(open ? String(tag.id) : null)}
                  >
                    {deleteItem(tag)}
                  </PlainCellMenu>
                )}
              </div>
            ))}
            {lockRow}
          </PlainTable>
        )}
        {createDialog}
        {locked && workspaceSlug ? (
          <Pricing
            slug={workspaceSlug}
            collapsed={false}
            plan={normalizePlan(plan || "free")}
            open={plansOpen}
            onOpenChange={setPlansOpen}
          />
        ) : null}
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
