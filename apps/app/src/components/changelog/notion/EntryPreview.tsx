"use client";

import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import type { ChangelogEntryWithTags } from "@/app/workspaces/[slug]/changelog/data";
import { FeedEditorStatic } from "@/components/editor/editor";
import { publicBoardUrlForWorkspace } from "@/config/nav";
import { changelogGroupOf } from "@/lib/changelog/view";
import { fetchWorkspaceMembers } from "@/lib/team/client";
import { teamQueryKeys } from "@/lib/team/keys";
import type { WorkspaceTag } from "@/types/changelog";
import { EntryBar } from "./EntryBar";
import { EntryDocument } from "./EntryDocument";
import { activeMembers } from "./EntryProperties";
import { PeekLeading, type PeekControls } from "./PeekLeading";

const noop = () => undefined;

/**
 * The entry drawn from its list row while the editor's copy loads. It looks like the editor but
 * takes no input, so nothing typed or saved can come from a row that may be a little behind.
 */
export function EntryPreview({
  workspaceSlug,
  item,
  tags,
  controls,
}: {
  workspaceSlug: string;
  item: ChangelogEntryWithTags;
  tags: WorkspaceTag[];
  controls: PeekControls;
}) {
  const router = useRouter();
  const { data: members } = useQuery({
    queryKey: teamQueryKeys.members(workspaceSlug),
    queryFn: () => fetchWorkspaceMembers(workspaceSlug),
    staleTime: 30_000,
  });
  const isDraft = item.status !== "published";
  const scheduledAt = item.scheduledAt ? new Date(item.scheduledAt) : null;

  return (
    <>
      <EntryBar
        leading={
          <PeekLeading
            {...controls}
            onExpand={() => router.push(`/workspaces/${workspaceSlug}/changelog/${item.id}/edit`)}
          />
        }
        inertActions
        workspaceSlug={workspaceSlug}
        entryId={item.id}
        isDraft={isDraft}
        scheduledAt={scheduledAt}
        isSaving={false}
        isDirty={false}
        onSave={noop}
        publicUrl={`${publicBoardUrlForWorkspace(workspaceSlug)}/changelog/p/${item.slug}`}
        onAskAi={noop}
        onPublish={noop}
        onUnpublish={noop}
        onSchedule={noop}
        onDeleted={noop}
      />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div inert className="flex min-h-full flex-col">
          <EntryDocument
            workspaceSlug={workspaceSlug}
            title={item.title}
            onTitleChange={noop}
            onTitleEnter={noop}
            coverImage={item.coverImage ?? null}
            onCoverChange={noop}
            group={changelogGroupOf(item)}
            isDraft={isDraft}
            scheduledAt={scheduledAt}
            publishedAt={item.publishedAt ? new Date(item.publishedAt) : null}
            onSchedule={noop}
            tags={tags}
            selectedTags={item.tags.map((tag) => tag.id)}
            onTagsChange={noop}
            members={activeMembers(members)}
            authorIds={item.authorIds?.length ? item.authorIds : [item.authorId]}
            onAuthorsChange={noop}
            relatedPostIds={item.relatedPostIds ?? []}
            onRelatedChange={noop}
            entryId={item.id}
            entrySlug={item.slug}
            onEntrySlugChange={noop}
            flags={{ isPinned: item.isPinned, isFeatured: item.isFeatured }}
            onFlagsChange={noop}
          >
            <FeedEditorStatic content={item.content} className="min-h-full" />
          </EntryDocument>
        </div>
      </div>
    </>
  );
}
