"use client";

import Activity from "../activity";
import { usePostActivity } from "@/hooks/usePostActivity";
import type { InitialActivity } from "@/types/activity";
import type { MergedRequestSummary } from "@/types/request";

const noop = () => {};

/** Status changes, merges and edits, under the page's own Activity heading. Comments sit above the description. */
export default function PageActivity({
  postId,
  workspaceSlug,
  initialActivity,
  mergedSources,
}: {
  postId: string;
  workspaceSlug: string;
  initialActivity?: InitialActivity;
  mergedSources?: MergedRequestSummary[];
}) {
  const activity = usePostActivity(postId, "workspace", initialActivity);
  return (
    <Activity
      variant="page"
      activity={activity}
      comments={[]}
      currentUserId={null}
      refetch={noop}
      postId={postId}
      workspaceSlug={workspaceSlug}
      surface="workspace"
      mergedSources={mergedSources}
    />
  );
}
