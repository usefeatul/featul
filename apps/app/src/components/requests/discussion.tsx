"use client";

import { Illustration } from "@featul/ui/components/illustration";
import type { ComponentProps } from "react";
import CommentList from "@/components/comments/CommentList";
import Activity from "./activity";
import { usePostActivity } from "@/hooks/usePostActivity";
import type { InitialActivity } from "@/types/activity";
import type { MergedRequestSummary } from "@/types/request";

type DiscussionProps = Omit<
  ComponentProps<typeof CommentList>,
  "renderDiscussion" | "hideHeading"
> & {
  initialActivity?: InitialActivity;
  mergedSources?: MergedRequestSummary[];
};

/** Public portals show comments only; the activity timeline is for the workspace. */
export default function Discussion(props: DiscussionProps) {
  if (props.surface === "public") {
    const {
      initialActivity: _initialActivity,
      mergedSources: _mergedSources,
      ...rest
    } = props;
    return <PublicDiscussion {...rest} />;
  }
  return <WorkspaceDiscussion {...props} />;
}

function PublicDiscussion(
  props: Omit<DiscussionProps, "initialActivity" | "mergedSources">,
) {
  return (
    <CommentList
      {...props}
      hideHeading
      renderDiscussion={(thread, count) => (
        <div className="space-y-3 pt-4">
          <h2 className="flex items-center gap-1.5 text-sm font-medium text-foreground">
            Comments
            <span className="text-xs tabular-nums text-muted-foreground">
              {count}
            </span>
          </h2>
          {thread ??
            (props.allowComments !== false && (
              <div className="flex flex-col items-center py-6 text-center text-sm text-muted-foreground">
                <Illustration name="comments" className="mb-3" />
                No comments yet. Start the conversation above.
              </div>
            ))}
        </div>
      )}
    />
  );
}

function WorkspaceDiscussion({
  initialActivity,
  mergedSources,
  ...props
}: DiscussionProps) {
  const activity = usePostActivity(
    props.postId,
    props.surface ?? "workspace",
    initialActivity,
  );
  return (
    <CommentList
      {...props}
      hideHeading
      flatComposer
      renderDiscussion={(_thread, _count, data) => (
        <Activity
          {...data}
          activity={activity}
          mergedSources={mergedSources}
          postId={props.postId}
          workspaceSlug={props.workspaceSlug}
          surface={props.surface ?? "workspace"}
          allowComments={props.allowComments}
          initialCollapsedIds={props.initialCollapsedIds}
        />
      )}
    />
  );
}
