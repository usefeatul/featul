"use client";

import React, { useState } from "react";
import { MoreVertical } from "@/components/global/icons";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverList,
  PopoverSeparator,
} from "@featul/ui/components/popover";
import { Button } from "@featul/ui/components/button";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { RequestEditAction } from "./actions/RequestEditAction";
import { RequestShareAction } from "./actions/RequestShareAction";
import { RequestReportAction } from "./actions/RequestReportAction";
import { RequestDeleteAction } from "./actions/RequestDeleteAction";
import EditPostModal from "./EditPostModal";
import ReportPostDialog from "./ReportPostDialog";
import type { SubdomainRequestDetailData } from "../../../types/subdomain";
import { usePostEditAccess } from "@/hooks/usePostEditAccess";

interface RequestActionsProps {
  post: SubdomainRequestDetailData;
  workspaceSlug: string;
}

export function RequestActions({ post, workspaceSlug }: RequestActionsProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const { canEdit } = usePostEditAccess({
    workspaceSlug,
    viewerCanEdit: post.viewerCanEdit,
  });

  return (
    <>
      <Popover>
        <ActionTooltip label="More options">
          <PopoverTrigger asChild>
            <Button
              variant="plain"
              size="icon"
              className="size-8 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground dark:hover:bg-white/[0.06]"
            >
              <MoreVertical className="size-4" />
              <span className="sr-only">More options</span>
            </Button>
          </PopoverTrigger>
        </ActionTooltip>
        <PopoverContent align="end" className="w-fit" list>
          <PopoverList>
            {canEdit ? (
              <RequestEditAction onClick={() => setEditOpen(true)} />
            ) : null}
            <RequestShareAction />
            <RequestReportAction onClick={() => setReportOpen(true)} />
            {canEdit ? (
              <>
                <PopoverSeparator />
                <RequestDeleteAction
                  postId={post.id}
                  workspaceSlug={workspaceSlug}
                />
              </>
            ) : null}
          </PopoverList>
        </PopoverContent>
      </Popover>

      {canEdit ? (
        <EditPostModal
          open={editOpen}
          onOpenChange={setEditOpen}
          workspaceSlug={workspaceSlug}
          post={post}
        />
      ) : null}

      <ReportPostDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        postId={post.id}
      />
    </>
  );
}
