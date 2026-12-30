import React from "react";
import { EmptyState } from "@featul/ui/components/empty-state";
import type { IllustrationName } from "@featul/ui/components/illustration";
import type { ActivityCategory } from "@/components/team/activity/utils";

const EMPTY: Record<ActivityCategory, { illustration: IllustrationName; title: string; description: string }> = {
  all: {
    illustration: "activity",
    title: "No activity yet",
    description: "What they do in this workspace shows up here.",
  },
  posts: {
    illustration: "posts",
    title: "No post activity",
    description: "Requests they post, edit or upvote show up here.",
  },
  comments: {
    illustration: "comments",
    title: "No comments yet",
    description: "Their comments on requests show up here.",
  },
  changelog: {
    illustration: "announcements",
    title: "No changelog activity",
    description: "Entries they write or publish show up here.",
  },
  tags: {
    illustration: "tags",
    title: "No tag activity",
    description: "Tags they create or delete show up here.",
  },
};

/** Why a tab of a member's activity has nothing in it. */
export function ActivityEmpty({ category, className }: { category: ActivityCategory; className?: string }) {
  return <EmptyState {...EMPTY[category]} className={className} />;
}
