"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { FeedEditor } from "@/components/editor/editor";
import type { JSONContent, MentionSuggestionItem } from "@featul/editor";
import TextareaAutosize from "react-textarea-autosize";
import { toast } from "sonner";
import type { EditorAction } from "./EditorHeaderContext";
import { CoverImageUploader } from "./CoverImageUploader";
import { SparklesIcon } from "@/components/global/icons";

import type { WorkspaceTag } from "@/types/changelog";
import { useChangelogEntry } from "../../hooks/useChangelogEntry";
import { fetchWorkspaceMembers } from "@/lib/team/client";
import { teamQueryKeys } from "@/lib/team/keys";
import ChangelogAiPanel from "./ChangelogAiPanel";
import { getChangelogAiSlashSuggestions } from "./ai/slash";
import { getPublishCheckIssues } from "./ai/publishCheck";
import WorkspaceHeader from "@/components/global/WorkspaceHeader";
import { openAssistantPanel, useAssistantPanel } from "@/hooks/useAssistantPanel";
import { PANEL_SHORTCUT_LABEL, usePanelShortcut } from "@/hooks/shortcut";

import { Related } from "./related";
import { PublishPanel } from "./PublishPanel";
import { SaveStatus } from "./SaveStatus";
import { TagSelector } from "./TagSelector";
import { Timeline } from "./timeline";
import { BackButton } from "@/components/global/BackButton";
import { useIsClassicDashboard } from "@/components/providers/DashboardDesign";
import { BarTip, barButtonClass } from "@/components/requests/page/RequestBar";
import { SidePeekIcon } from "@/components/requests/page/icons";
import { publicBoardUrlForWorkspace } from "@/config/nav";
import { REQUEST_PEEK_PARAM } from "@/hooks/useRequestPeek";
import { useBreadcrumbPage } from "@/lib/breadcrumb/store";
import { changelogGroupOf } from "@/lib/changelog/view";
import { cn } from "@featul/ui/lib/utils";
import { EntryBar } from "./notion/EntryBar";
import { EntryDocument } from "./notion/EntryDocument";
import { activeMembers, memberName } from "./notion/EntryProperties";
import { EntryStatusChip } from "./notion/ChangelogRow";
import { PeekLeading, type PeekControls } from "./notion/PeekLeading";

const ENABLE_CHANGELOG_AI = true;

interface ChangelogEditorProps {
  workspaceSlug: string;
  mode: "create" | "edit";
  initialAiOpen?: boolean;
  initialAiWidth?: number;
  entryId?: string;
  initialData?: {
    title: string;
    content: JSONContent;
    summary?: string | null;
    coverImage?: string | null;
    tags: string[];
    relatedPostIds?: string[];
    status: "draft" | "published";
    scheduledAt?: Date | null;
    publishedAt?: Date | null;
    /** Public URL segment; only known once the entry exists. */
    slug?: string;
  };
  availableTags: WorkspaceTag[];
  /** Credited authors; a new entry starts with whoever creates it. */
  initialAuthorIds?: string[];
  /** Set when the editor is the list's side peek rather than a page of its own. */
  peek?: PeekControls;
}

export function ChangelogEditor({
  workspaceSlug,
  mode,
  initialAiOpen = mode === "create",
  initialAiWidth,
  entryId,
  initialData,
  availableTags,
  initialAuthorIds,
  peek,
}: ChangelogEditorProps) {
  const router = useRouter();
  const classic = useIsClassicDashboard();
  const listHref = `/workspaces/${workspaceSlug}/changelog`;
  const scrollRef = useRef<HTMLElement>(null);
  const [isAiOpen, setIsAiOpen] = useAssistantPanel(initialAiOpen);
  const [aiComposerFocusRequest, setAiComposerFocusRequest] = useState(0);
  // On a phone the assistant covers the whole page, so the new page only shows it once asked here.
  const [askedForAi, setAskedForAi] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<{
    text: string;
    attachFeedback?: boolean;
    attachThisWeek?: boolean;
    publishCheck?: boolean;
  } | null>(null);

  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [workspaceTags, setWorkspaceTags] = useState(availableTags);
  // The workspace layout loads these with the page, so authors show at once.
  const { data: allMembers } = useQuery({
    queryKey: teamQueryKeys.members(workspaceSlug),
    queryFn: () => fetchWorkspaceMembers(workspaceSlug),
    staleTime: 30_000,
  });
  const members = useMemo(() => activeMembers(allMembers), [allMembers]);
  const mentionSuggestions = useMemo(
    () =>
      (allMembers ?? [])
        .filter((member) => member.userId)
        .map(
          (member) =>
            ({
              id: member.userId,
              label: member.name || member.email?.split("@")[0] || member.userId.slice(0, 8),
              email: member.email ?? null,
              avatarUrl: member.image ?? null,
            }) satisfies MentionSuggestionItem,
        ),
    [allMembers],
  );
  const [entrySlug, setEntrySlug] = useState(initialData?.slug ?? "");
  const [publishedAt, setPublishedAt] = useState<Date | null>(
    initialData?.publishedAt ?? null,
  );

  const {
    editorRef,
    title,
    setTitle,
    summary,
    setSummary,
    coverImage,
    setCoverImage,
    selectedTags,
    setSelectedTags,
    relatedPostIds,
    setRelatedPostIds,
    authorIds,
    setAuthorIds,
    isDraft,
    setIsDraft,
    scheduledAt,
    setScheduledAt,
    isSaving,
    isDirty,
    setIsDirty,
    handleImageUpload,
    handleSave,
    requestSave,
    flush,
    discard,
    syncPublishState,
  } = useChangelogEntry({
    workspaceSlug,
    mode,
    entryId,
    initialData,
    initialAuthorIds,
    autoSaveSuspended: isAiGenerating,
    quiet: !classic,
    saveOnLeave: !classic,
    onSaved: (saved) => {
      if (!peek || !entryId) return;
      const author = members.find((member) => member.userId === saved.authorIds[0]);
      peek.onSaved(entryId, {
        title: saved.title,
        content: saved.content,
        coverImage: saved.coverImage,
        authorIds: saved.authorIds,
        tags: workspaceTags.filter((tag) => saved.tags.includes(tag.id)),
        relatedPostIds: saved.relatedPostIds,
        status: saved.isDraft ? "draft" : "published",
        scheduledAt: saved.scheduledAt,
        publishedAt: saved.isDraft ? publishedAt : (publishedAt ?? new Date()),
        updatedAt: new Date(),
        ...(author ? { authorName: memberName(author), authorImage: author.image ?? null } : {}),
      });
    },
  });

  // A publish or unschedule from the row's menu, while the entry is open beside it.
  const rowState = peek?.item
    ? `${peek.item.status}:${peek.item.scheduledAt ? new Date(peek.item.scheduledAt).getTime() : ""}`
    : "";
  const rowStateRef = useRef(rowState);
  const rowRef = useRef(peek?.item);
  rowRef.current = peek?.item;
  useEffect(() => {
    const row = rowRef.current;
    if (!row || rowStateRef.current === rowState) return;
    rowStateRef.current = rowState;
    syncPublishState(row.status !== "published", row.scheduledAt ? new Date(row.scheduledAt) : null);
    if (row.publishedAt) setPublishedAt(new Date(row.publishedAt));
  }, [rowState, syncPublishState]);

  const openAiPanel = useCallback(() => {
    setAskedForAi(true);
    setIsAiOpen(true);
  }, [setIsAiOpen]);

  // Names the entry in the top bar; a peek leaves the list's own trail.
  useBreadcrumbPage(classic || peek ? null : title.trim() || "Untitled");

  usePanelShortcut(() => {
    if (!peek) setIsAiOpen(!isAiOpen);
  });

  const openAiForSelection = useCallback(() => {
    setAskedForAi(true);
    setIsAiOpen(true);
    setAiComposerFocusRequest((request) => request + 1);
  }, [setIsAiOpen]);

  const saveWithCheck = useCallback(async () => {
    if (!isDraft || scheduledAt) {
      const issues = getPublishCheckIssues({
        title,
        contentMarkdown: editorRef.current?.getMarkdown(),
        coverImage,
        attachedPostTitles: [],
      });
      if (issues.length > 0) {
        toast.message("Publish check", {
          description: issues.join(" · "),
        });
      }
    }
    await handleSave();
  }, [isDraft, scheduledAt, title, coverImage, editorRef, handleSave]);

  /** Says why an entry can't go out yet, before anything changes on screen. */
  const canGoOut = () => {
    const markdown = editorRef.current?.getMarkdown()?.trim();
    if (title.trim() && markdown) return true;
    toast.error(title.trim() ? "Please add some content" : "Please enter a title");
    return false;
  };
  const publish = () => {
    setIsDraft(false);
    setPublishedAt((current) => current ?? new Date());
    requestSave();
  };
  const unpublish = () => {
    setIsDraft(true);
    requestSave();
  };
  const schedule = (next: Date | null) => {
    setScheduledAt(next);
    requestSave();
  };

  const additionalSlashSuggestions = useCallback(
    ({ query }: { query: string }) => {
      if (query && !query.startsWith("ai")) {
        return [];
      }

      return getChangelogAiSlashSuggestions({
        onOpenPanel: openAiPanel,
        onStartPrompt: (text, options) => {
          setPendingPrompt({ text, ...options });
          openAiPanel();
        },
      });
    },
    [openAiPanel],
  );

  const headerActions: EditorAction[] = [
    {
      key: "publish",
      label: "Publishing",
      type: "custom",
      onClick: () => {},
      render: () => (
        <PublishPanel
          workspaceSlug={workspaceSlug}
          entryId={entryId}
          entrySlug={entrySlug}
          onEntrySlugChange={setEntrySlug}
          isDraft={isDraft}
          scheduledAt={scheduledAt}
          publishedAt={publishedAt}
          onPublish={publish}
          onUnpublish={unpublish}
          onScheduleChange={schedule}
          members={members}
          authorIds={authorIds}
          onAuthorIdsChange={(ids) => {
            setAuthorIds(ids);
            setIsDirty(true);
          }}
          tags={workspaceTags}
          selectedTagIds={selectedTags}
          onTagIdsChange={(tags) => {
            setSelectedTags(tags);
            setIsDirty(true);
          }}
        />
      ),
    },
    ...(ENABLE_CHANGELOG_AI && !isAiOpen
      ? [
          {
            key: "ai",
            label: "Show AI assistant",
            type: "button" as const,
            variant: "plain" as const,
            shortcut: PANEL_SHORTCUT_LABEL,
            icon: <SparklesIcon className="size-4" aria-hidden="true" />,
            onClick: openAiPanel,
          },
        ]
      : []),
  ];

  const assistant = ENABLE_CHANGELOG_AI && !peek ? (
    <ChangelogAiPanel
      key={`${workspaceSlug}:${entryId ?? "draft"}`}
      open={isAiOpen}
      initialWidth={initialAiWidth}
      onOpenChange={setIsAiOpen}
      workspaceSlug={workspaceSlug}
      entryId={entryId}
      editorRef={editorRef}
      title={title}
      setTitle={setTitle}
      summary={summary}
      setSummary={setSummary}
      selectedTags={selectedTags}
      setSelectedTags={setSelectedTags}
      availableTags={workspaceTags}
      onAvailableTagsChange={setWorkspaceTags}
      coverImage={coverImage}
      setIsDirty={setIsDirty}
      onGeneratingChange={setIsAiGenerating}
      pendingPrompt={pendingPrompt}
      onPendingPromptHandled={() => setPendingPrompt(null)}
      composerFocusRequest={aiComposerFocusRequest}
      inlineActions={!classic}
    />
  ) : null;

  const editor = (
    <FeedEditor
      ref={editorRef}
      initialContent={initialData?.content}
      placeholder={classic ? "Start typing or type /ai for AI commands" : "Press / for commands"}
      className="min-h-full"
      mentionSuggestions={mentionSuggestions}
      onImageUpload={handleImageUpload}
      // The side peek has no assistant; "Ask AI" in its bar opens the full page.
      additionalSlashSuggestions={peek ? undefined : additionalSlashSuggestions}
      onAiSelection={peek ? undefined : openAiForSelection}
      onUpdate={() => setIsDirty(true)}
    />
  );

  if (!classic) {
    const publicUrl = `${publicBoardUrlForWorkspace(workspaceSlug)}/changelog/p/${entrySlug}`;
    const editHref = `${listHref}/${entryId}/edit`;
    // Write what's pending before another view of the entry reads it.
    const go = async (href: string) => {
      await flush();
      router.push(href);
    };
    const group = changelogGroupOf({ status: isDraft ? "draft" : "published", scheduledAt });

    const bar = (
      <EntryBar
        leading={
          peek ? (
            <PeekLeading {...peek} onExpand={() => void go(editHref)} />
          ) : (
            <>
              <BackButton href={listHref} label="Changelog" className="-ml-2 lg:hidden" />
              {entryId ? (
                <BarTip label="Open in side peek">
                  <button
                    type="button"
                    aria-label="Open in side peek"
                    onClick={() => void go(`${listHref}?${REQUEST_PEEK_PARAM}=${entryId}`)}
                    className={cn(barButtonClass, "max-lg:hidden")}
                  >
                    <SidePeekIcon />
                  </button>
                </BarTip>
              ) : null}
              <span className="ml-1.5 inline-flex max-sm:hidden">
                <EntryStatusChip group={group} />
              </span>
            </>
          )
        }
        workspaceSlug={workspaceSlug}
        entryId={entryId}
        isDraft={isDraft}
        scheduledAt={scheduledAt}
        isSaving={isSaving}
        isDirty={isDirty}
        showSaved={!peek}
        onSave={() => void saveWithCheck()}
        publicUrl={publicUrl}
        onAskAi={
          peek
            ? () => {
                openAssistantPanel();
                void go(editHref);
              }
            : !ENABLE_CHANGELOG_AI || (isAiOpen && askedForAi)
              ? undefined
              : openAiPanel
        }
        // Docked open on a wide screen, the assistant needs no button there.
        askAiClassName={!peek && isAiOpen ? "lg:hidden" : undefined}
        onPublish={() => {
          if (!canGoOut()) return;
          const issues = getPublishCheckIssues({
            title,
            contentMarkdown: editorRef.current?.getMarkdown(),
            coverImage,
            attachedPostTitles: [],
          });
          if (issues.length > 0) toast.message("Publish check", { description: issues.join(" · ") });
          publish();
        }}
        onUnpublish={unpublish}
        onSchedule={(next) => {
          if (next && !canGoOut()) return;
          schedule(next);
        }}
        onDeleted={() => {
          discard();
          if (peek) peek.onClose();
          else router.push(listHref);
        }}
      />
    );

    const page = (
      <EntryDocument
        size={peek ? "peek" : "page"}
        workspaceSlug={workspaceSlug}
        title={title}
        onTitleChange={(next) => {
          setTitle(next);
          setIsDirty(true);
        }}
        onTitleEnter={() => editorRef.current?.focus()}
        autoFocusTitle={mode === "create"}
        coverImage={coverImage}
        onCoverChange={(url) => {
          setCoverImage(url);
          setIsDirty(true);
        }}
        group={group}
        isDraft={isDraft}
        scheduledAt={scheduledAt}
        publishedAt={publishedAt}
        onSchedule={(next) => {
          if (next && !canGoOut()) return;
          schedule(next);
        }}
        tags={workspaceTags}
        selectedTags={selectedTags}
        onTagsChange={(tags) => {
          setSelectedTags(tags);
          setIsDirty(true);
        }}
        members={members}
        authorIds={authorIds}
        onAuthorsChange={(ids) => {
          setAuthorIds(ids);
          setIsDirty(true);
        }}
        relatedPostIds={relatedPostIds}
        onRelatedChange={(ids) => {
          setRelatedPostIds(ids);
          setIsDirty(true);
        }}
        entryId={entryId}
        entrySlug={entrySlug}
        onEntrySlugChange={(next) => {
          setEntrySlug(next);
          if (peek && entryId) peek.onSaved(entryId, { slug: next });
        }}
      >
        {editor}
      </EntryDocument>
    );

    if (peek) {
      return (
        <>
          {bar}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{page}</div>
        </>
      );
    }

    return (
      <div
        data-changelog-editor
        className="relative min-h-[calc(100dvh-var(--workspace-mobile-nav-height))] bg-background lg:flex lg:h-(--workspace-frame-height) lg:min-h-(--workspace-frame-height) lg:overflow-hidden"
      >
        <div className="flex min-w-0 flex-1 flex-col bg-background lg:min-h-0">
          {bar}
          <div className="relative flex min-h-0 flex-1 flex-col">
            <Timeline scrollRef={scrollRef} title={title} />
            <article
              ref={scrollRef}
              className="scrollbar-hide w-full min-w-0 bg-background lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain"
            >
              {page}
            </article>
          </div>
        </div>
        <div className={cn("contents", !askedForAi && "max-lg:hidden")}>{assistant}</div>
      </div>
    );
  }

  return (
    <div
      data-changelog-editor
      className="relative min-h-[calc(100dvh-var(--workspace-mobile-nav-height))] bg-background lg:flex lg:h-(--workspace-frame-height) lg:min-h-(--workspace-frame-height) lg:overflow-hidden"
    >
      <div
        className="flex min-w-0 flex-1 flex-col bg-background lg:min-h-0"
      >
        <WorkspaceHeader
          embeddedInEditor
          editorActions={headerActions}
        />
        <div className="relative flex min-h-0 flex-1 flex-col">
          <Timeline scrollRef={scrollRef} title={title} />
          <article
            ref={scrollRef}
            className="scrollbar-hide lg:pl-9 flex min-h-[calc(100dvh-3rem-var(--workspace-mobile-nav-height))] w-full min-w-0 flex-col bg-background lg:min-h-0 lg:w-auto lg:flex-1 lg:overflow-y-auto lg:overscroll-contain"
          >
            <div className="mx-auto w-full max-w-4xl shrink-0 px-4 pt-6 sm:px-6 sm:pt-8">
              <CoverImageUploader
                workspaceSlug={workspaceSlug}
                coverImage={coverImage}
                onCoverImageChange={(url) => {
                  setCoverImage(url);
                  setIsDirty(true);
                }}
              />
            </div>

            <header className="mx-auto w-full max-w-4xl shrink-0 px-4 pb-2 pt-4 sm:px-6">
              <div className="flex w-full flex-wrap items-center gap-1">
                <TagSelector
                  availableTags={workspaceTags}
                  selectedTags={selectedTags}
                  onTagsChange={(tags) => {
                    setSelectedTags(tags);
                    setIsDirty(true);
                  }}
                />
                <Related
                  workspaceSlug={workspaceSlug}
                  selectedIds={relatedPostIds}
                  onChange={(ids) => {
                    setRelatedPostIds(ids);
                    setIsDirty(true);
                  }}
                />
              </div>
            </header>

            <div className="mx-auto w-full max-w-4xl flex-1 px-4 pb-28 pt-4 sm:px-6">
              <TextareaAutosize
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="Enter a title"
                className="mb-6 w-full resize-none overflow-hidden border-none bg-transparent text-2xl font-semibold tracking-tight placeholder:text-muted-foreground/50 focus:outline-none focus:ring-0"
                minRows={1}
                autoFocus={mode === "create"}
              />
              <div className="min-h-[calc(100%-4rem)] [&_.ProseMirror]:border-none [&_.ProseMirror]:outline-none [&_.ProseMirror:focus]:outline-none [&_.ProseMirror:focus]:ring-0">
                {editor}
              </div>
            </div>
          </article>
          <SaveStatus
            isSaving={isSaving}
            isDirty={isDirty}
            onSave={() => void saveWithCheck()}
            className="fixed bottom-[calc(var(--workspace-mobile-nav-height)+1rem)] left-4 lg:absolute lg:bottom-4"
          />
        </div>
      </div>

      {assistant}
    </div>
  );
}

export default ChangelogEditor;
