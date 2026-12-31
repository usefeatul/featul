"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { peekBodyClass } from "@/components/requests/page/notion";
import { PeekState, peekReason } from "@/components/global/peek/PeekState";
import { fetchArticleRecord } from "@/hooks/useArticleEditor";
import { usePeekKeys } from "@/hooks/usePeekKeys";
import type { HelpAdminArticle, HelpAdminCollection, HelpArticleRecord } from "../types";
import { ArticlePeekLeading, type ArticleSteps } from "./ArticleBar";
import { ArticleDocument } from "./ArticleDocument";
import { AuthorsValue } from "./authors";
import { ArticleEditor } from "./ArticleEditor";

type ArticlePeekProps = {
  workspaceSlug: string;
  articleId: string;
  /** The table's row; gone once the article is deleted. */
  item?: HelpAdminArticle;
  collections: HelpAdminCollection[];
  /** Loaded with the page, so a refresh shows the article at once. */
  initialRecord?: HelpArticleRecord;
  position?: string;
  prevId?: string;
  nextId?: string;
  onOpen: (articleId: string) => void;
  onClose: () => void;
};

/** An article opened in a panel on the right, editable, with the table still in view. */
export default function ArticlePeek({
  workspaceSlug,
  articleId,
  item,
  collections,
  initialRecord,
  position,
  prevId,
  nextId,
  onOpen,
  onClose,
}: ArticlePeekProps) {
  const router = useRouter();
  const editHref = `/workspaces/${workspaceSlug}/help/${articleId}/edit`;
  // The editor takes this as its starting point, so fetch afresh unless the page just brought it.
  const { data: record, isError, error, refetch, isFetching } = useQuery<HelpArticleRecord>({
    queryKey: ["help-article", workspaceSlug, articleId],
    queryFn: () => fetchArticleRecord(workspaceSlug, articleId),
    initialData: initialRecord,
    staleTime: initialRecord ? Infinity : 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    // A missing article or one you can't edit won't turn up on a second try.
    retry: (count, failure) => count < 1 && peekReason(failure) === "error",
  });

  const steps: ArticleSteps = {
    position,
    onPrev: prevId ? () => onOpen(prevId) : undefined,
    onNext: nextId ? () => onOpen(nextId) : undefined,
  };
  usePeekKeys({ onPrev: steps.onPrev, onNext: steps.onNext, onClose });

  // Deleted from its row or in bulk while open here.
  const [seen, setSeen] = useState<string>();
  if (item && seen !== item.id) setSeen(item.id);
  const gone = seen === articleId && !item;
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (gone) close.current();
  }, [gone]);

  return (
    <aside aria-label="Article" className={peekBodyClass}>
      {record ? (
        <ArticleEditor
          key={record.id}
          workspaceSlug={workspaceSlug}
          size="peek"
          record={record}
          item={item}
          collections={collections}
          onDeleted={onClose}
          leading={(flush) => (
            <ArticlePeekLeading
              {...steps}
              onClose={onClose}
              // Write what's pending before the full page reads it.
              onExpand={() => void flush().then(() => router.push(editHref))}
            />
          )}
        >
          {({ bar, page }) => (
            <>
              {bar}
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{page}</div>
            </>
          )}
        </ArticleEditor>
      ) : (
        <>
          <div className="flex h-12 shrink-0 items-center gap-0.5 px-3 sm:px-4">
            <ArticlePeekLeading {...steps} onClose={onClose} onExpand={() => router.push(editHref)} />
          </div>
          {isError ? (
            <PeekState
              kind="article"
              reason={peekReason(error)}
              onRetry={() => void refetch()}
              retrying={isFetching}
              onClose={onClose}
            />
          ) : item ? (
            // The row already knows nearly everything, so it stands in while the text loads.
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <ArticleDocument
                key={item.id}
                workspaceSlug={workspaceSlug}
                title={item.title}
                summary={item.summary ?? ""}
                status={item.status}
                collectionId={item.collectionId}
                collections={collections}
                slug={item.slug}
                articleId={item.id}
                authors={<AuthorsValue authors={item.authors} />}
                stats={item}
              />
            </div>
          ) : null}
        </>
      )}
    </aside>
  );
}
