import type { PostActivityPage } from "@featul/api/activity/post";
import type { ActivityAction } from "@featul/api/activity/actions";
import type { MemberActivityPost } from "@featul/api/member/load";

export interface TagSummary {
    id?: string;
    name?: string;
    slug?: string;
    color?: string;
}

/** Diff-style fields for activity rows (status and tag changes). */
export interface ActivityMetadata {
    tagSummaries?: TagSummary[];
    tags?: TagSummary[];
    status?: string;
    roadmapStatus?: string;
    fromStatus?: string;
    toStatus?: string;
    hasTagsChange?: boolean;
    hasTagsAdded?: boolean;
    hasTagsRemoved?: boolean;
    color?: string;
    slug?: string;
    [key: string]: unknown;
}

export interface ActivityItem {
    id: string;
    type: ActivityAction | string;
    entity?: string;
    entityId?: string;
    title?: string;
    summary?: string;
    status?: string;
    metadata?: ActivityMetadata;
    createdAt: string | Date;
    /** Member activity only: the start of the comment written. */
    excerpt?: string;
    /** Member activity only: the request concerned, as it stands now. */
    post?: MemberActivityPost;
}

/** Activity page plus nextCursor for infinite scroll. */
export interface PaginatedActivity {
    items: ActivityItem[];
    nextCursor: string | null;
}

export type InitialActivity = {
  page: PostActivityPage;
  userId: string | null;
  updatedAt: number;
};
