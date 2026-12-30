"use client";

import { useCallback, useEffect, useRef, useState, type ComponentProps } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { BackButton } from "@/components/global/BackButton";
import { BarTip, barButtonClass } from "@/components/requests/page/RequestBar";
import { SidePeekIcon } from "@/components/requests/page/icons";
import { notion } from "@/components/requests/page/notion";
import { fetchArticleRecord } from "@/hooks/useArticleEditor";
import { REQUEST_PEEK_PARAM } from "@/hooks/useRequestPeek";
import { usePeekKeys } from "@/hooks/usePeekKeys";
import { useHelpTree } from "@/hooks/useHelpTree";
import { cn } from "@featul/ui/lib/utils";
import type { HelpAdminTree, HelpArticleRecord } from "../types";
import { ArticleStepper, type ArticleSteps } from "./ArticleBar";
import { MoreArticles, ReaderFeedback } from "./ArticleDocument";
import { ArticleEditor } from "./ArticleEditor";
import { NO_COLLECTION, groupKeyOf } from "./view";

const MORE_LIMIT = 5;

/** The records a page has already been opened with. */
const opened = new WeakSet<HelpArticleRecord>();

/** An article on a page of its own, laid out like a request. Also where a new one is written. */
export default function ArticlePage(props: ComponentProps<typeof Article>) {
  const { record } = props;
  const pathname = usePathname();
  // Going Back can bring this page out of the router's memory as it was first loaded: with the
  // old text, or, for a new article, empty at the address it was later given. Writing there would
  // save over the newer text or make a second article, so the saved one is read instead.
  const [rereadId] = useState(() =>
    record ? (opened.has(record) ? record.id : undefined) : pathname.match(/\/help\/([^/]+)\/edit$/)?.[1],
  );
  useEffect(() => {
    if (record) opened.add(record);
  }, [record]);
  return rereadId ? <Reread {...props} articleId={rereadId} /> : <Article {...props} />;
}

function Reread({ articleId, ...props }: ComponentProps<typeof Article> & { articleId: string }) {
  const { workspaceSlug } = props;
  const { data, isError, isFetchedAfterMount } = useQuery({
    queryKey: ["help-article", workspaceSlug, articleId],
    queryFn: () => fetchArticleRecord(workspaceSlug, articleId),
    staleTime: Infinity,
    refetchOnMount: "always",
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  });
  if (data && isFetchedAfterMount && !isError) return <Article {...props} record={data} />;
  return (
    <p className={cn("m-0 px-6 pt-10 text-sm sm:px-14", notion.font, notion.faint)}>
      {isError ? "This article couldn't load." : "Loading…"}
    </p>
  );
}

function Article({
  workspaceSlug,
  record,
  initialTree,
  initialTitle,
  initialCollectionId,
}: {
  workspaceSlug: string;
  /** Unset for a new article. */
  record?: HelpArticleRecord;
  initialTree: HelpAdminTree;
  initialTitle?: string;
  initialCollectionId?: string | null;
}) {
  const router = useRouter();
  const { data: tree = initialTree } = useHelpTree(workspaceSlug, initialTree);
  const listHref = `/workspaces/${workspaceSlug}/help`;
  const hrefFor = (articleId: string) => `${listHref}/${articleId}/edit`;

  // The article this page is showing, which a new one only has once saved.
  const createdId = useRef(record?.id);
  const item = tree.articles.find((article) => article.id === createdId.current);
  const group = item ? groupKeyOf(item) : undefined;
  const siblings = group ? tree.articles.filter((article) => groupKeyOf(article) === group) : [];
  const index = item ? siblings.indexOf(item) : -1;
  const collectionName =
    group && group !== NO_COLLECTION ? tree.collections.find((c) => c.id === group)?.name : "No collection";

  const flushRef = useRef<() => Promise<unknown>>(() => Promise.resolve());
  const go = useCallback(
    (href: string) => {
      void flushRef.current().then(() => router.push(href));
    },
    [router],
  );
  const prev = siblings[index - 1];
  const next = index >= 0 ? siblings[index + 1] : undefined;
  const steps: ArticleSteps = {
    position: item ? `${index + 1} of ${siblings.length} in ${collectionName}` : undefined,
    onPrev: prev ? () => go(hrefFor(prev.id)) : undefined,
    onNext: next ? () => go(hrefFor(next.id)) : undefined,
  };
  usePeekKeys({ onPrev: steps.onPrev, onNext: steps.onNext });

  return (
    <ArticleEditor
      workspaceSlug={workspaceSlug}
      size="page"
      record={record}
      item={item}
      collections={tree.collections}
      initialTitle={initialTitle}
      initialCollectionId={initialCollectionId}
      nameInTopBar
      // The address changes without reloading, so the cursor stays where it is.
      onCreated={(articleId) => {
        createdId.current = articleId;
        window.history.replaceState(null, "", hrefFor(articleId));
      }}
      onDeleted={() => router.push(listHref)}
      leading={(flush) => {
        flushRef.current = flush;
        return (
          <>
            <BackButton href={listHref} label="Help Center" className="-ml-2 lg:hidden" />
            <BarTip label="Open in side peek">
              <button
                type="button"
                aria-label="Open in side peek"
                disabled={!item}
                onClick={() => item && go(`${listHref}?${REQUEST_PEEK_PARAM}=${item.id}`)}
                className={cn(barButtonClass, "max-lg:hidden")}
              >
                <SidePeekIcon />
              </button>
            </BarTip>
            <ArticleStepper {...steps} />
          </>
        );
      }}
      after={({ collectionId, flush, history }) => {
        if (!item) return null;
        const key = collectionId ?? NO_COLLECTION;
        const others = tree.articles
          .filter((article) => groupKeyOf(article) === key && article.id !== item.id)
          .slice(0, MORE_LIMIT);
        const name = tree.collections.find((c) => c.id === collectionId)?.name;
        return (
          <>
            <ReaderFeedback workspaceSlug={workspaceSlug} stats={item} />
            {history}
            <MoreArticles
              heading={name ? `More in ${name}` : "More without a collection"}
              articles={others}
              hrefFor={hrefFor}
              newHref={`${listHref}/new?collection=${collectionId ?? NO_COLLECTION}`}
              onGo={(href) => void flush().then(() => router.push(href))}
            />
          </>
        );
      }}
    >
      {({ bar, page }) => (
        <div
          data-changelog-editor
          className="relative min-h-[calc(100dvh-var(--workspace-mobile-nav-height))] bg-background lg:flex lg:h-(--workspace-frame-height) lg:min-h-(--workspace-frame-height) lg:flex-col lg:overflow-hidden"
        >
          {bar}
          <div className="scrollbar-hide min-w-0 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain">{page}</div>
        </div>
      )}
    </ArticleEditor>
  );
}
