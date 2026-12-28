import { cache } from "react";
import { getServerSession } from "@featul/auth/session";
import { db } from "@featul/db";
import { hasActiveWorkspaceAccess } from "@featul/api/shared/access";

/**
 * Team-only posts are for the workspace's owner and active members. Workspace pages are
 * gated by their layout, which a crafted RSC request can skip, so the queries ask too.
 */
export const canViewPrivatePosts = cache(
  async (workspaceId: string, ownerId: string) => {
    const session = await getServerSession();
    return hasActiveWorkspaceAccess(
      { db },
      workspaceId,
      ownerId,
      session?.user?.id,
    );
  },
);
