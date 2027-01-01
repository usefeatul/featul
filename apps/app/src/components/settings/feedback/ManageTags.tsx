"use client";

import { client } from "@featul/api/client";
import type { FeedbackTag } from "@/types/settings";
export type { FeedbackTag } from "@/types/settings";
import PlanNotice from "../global/PlanNotice";
import { TagManagerSection } from "../global/TagManagerSection";
import { useSettingsPlain } from "../global/plain";

export default function ManageTags({
  slug,
  plan,
  initialTags,
}: {
  slug: string;
  plan?: string;
  initialTags?: FeedbackTag[];
}) {
  const plain = useSettingsPlain();
  return (
    <TagManagerSection
      queryKey={["workspace-tags", slug]}
      relatedQueryKeys={[["tags", slug]]}
      initialTags={initialTags}
      plan={plan}
      workspaceSlug={slug}
      limitKey="maxTags"
      limitReachedMessage={(limit) => `Tags limit reached (${limit})`}
      loadTags={async () => {
        const res = await client.board.tagsByWorkspaceSlug.$get({ slug });
        const d = await res.json();
        const raw =
          (
            d as {
              tags?: {
                id: string;
                name: string;
                slug: string;
                count?: number | null;
              }[];
            } | null
          )?.tags || [];

        return raw.map(
          (t) =>
            ({
              id: t.id,
              name: t.name,
              slug: t.slug,
              postCount: Number(t.count || 0),
            }) satisfies FeedbackTag,
        );
      }}
      createTag={(name) => client.board.tagsCreate.$post({ slug, name })}
      deleteTag={(tag) =>
        client.board.tagsDelete.$post({ slug, tagSlug: String(tag.slug) })
      }
      title={plain ? "Tags" : "Manage Tags"}
      description={
        plain
          ? "Labels your team and visitors can put on requests."
          : "Tags are additional labels that can be added to feedback. They are useful for categorizing feedback."
      }
      createButtonLabel={plain ? "New tag" : "Create tag"}
      createDialogTitle="Create tag"
      createDialogDescription="Add a new tag to categorize feedback."
      createActionLabel="Create"
      createLoadingLabel="Creating..."
      renderPlanNotice={(tagCount) => (
        <PlanNotice
          slug={slug}
          feature="tags"
          plan={plan}
          tagsCount={tagCount}
        />
      )}
    />
  );
}
