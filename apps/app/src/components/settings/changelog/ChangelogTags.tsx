"use client";

import PlanNotice from "../global/PlanNotice";
import { client } from "@featul/api/client";
import type { ChangelogTag } from "@/types/settings";
export type { ChangelogTag } from "@/types/settings";
import { TagManagerSection } from "../global/TagManagerSection";
import { useSettingsPlain } from "../global/plain";

export default function ChangelogTags({
  slug,
  initialPlan,
  initialTags,
}: {
  slug: string;
  initialPlan?: string;
  initialTags?: ChangelogTag[];
}) {
  const plain = useSettingsPlain();
  return (
    <TagManagerSection
      queryKey={["changelog-tags", slug]}
      initialTags={initialTags}
      plan={initialPlan}
      workspaceSlug={slug}
      limitKey="maxChangelogTags"
      limitReachedMessage={(limit) => `Changelog tags limit reached (${limit})`}
      loadTags={async () => {
        const res = await client.changelog.tagsList.$get({ slug });
        const d = await res.json();
        const tags = (d as { tags?: ChangelogTag[] } | null)?.tags;
        return Array.isArray(tags) ? tags : [];
      }}
      createTag={(name) => client.changelog.tagsCreate.$post({ slug, name })}
      deleteTag={(tag) =>
        client.changelog.tagsDelete.$post({ slug, tagId: String(tag.id) })
      }
      title={plain ? "Tags" : "Changelog Tags"}
      description={
        plain ? "Labels that sort your updates on the changelog." : "Create and manage tags to categorize your changelog updates."
      }
      createButtonLabel={plain ? "New tag" : "Add tag"}
      emptyKind="update"
      emptyLine="Tags group your updates, like New or Fixed."
      createDialogTitle="Add tag"
      createDialogDescription="Create a new tag for your changelog."
      createActionLabel="Save"
      createLoadingLabel="Saving..."
      renderPlanNotice={(tagCount) => (
        <PlanNotice
          slug={slug}
          feature="changelog_tags"
          plan={initialPlan}
          changelogTagsCount={tagCount}
        />
      )}
    />
  );
}
