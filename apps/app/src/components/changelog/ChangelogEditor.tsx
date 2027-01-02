"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { FeedEditor } from "@/components/editor/editor";
import type { JSONContent, MentionSuggestionItem } from "@featul/editor";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import type { ChangelogFlags } from "@/components/global/flag-visuals";

import type { WorkspaceTag } from "@/types/changelog";
import { useEditorImages } from "@/hooks/useEditorImages";
import { useChangelogEntry } from "../../hooks/useChangelogEntry";
import { fetchWorkspaceMembers } from "@/lib/team/client";
import { teamQueryKeys } from "@/lib/team/keys";
import ChangelogAiPanel from "./ChangelogAiPanel";
import { getChangelogAiSlashSuggestions } from "./ai/slash";
import { getPublishCheckIssues } from "./ai/publishCheck";
import { openAssistantPanel, useAssistantPanel } from "@/hooks/useAssistantPanel";
import { usePanelShortcut } from "@/hooks/shortcut";

import { Timeline } from "./timeline";
import { BackButton } from "@/components/global/BackButton";
import { BarTip, barButtonClass } from "@/components/requests/page/RequestBar";
import { SidePeekIcon } from "@/components/requests/page/icons";
import { publicBoardUrlForWorkspace } from "@/config/nav";
import { REQUEST_PEEK_PARAM } from "@/hooks/useRequestPeek";
import { changelogGroupOf } from "@/lib/changelog/view";
import { cn } from "@featul/ui/lib/utils";
import Pricing from "@/components/sidebar/pricing";
import { EntryBar } from "./notion/EntryBar";
import { EntryCapTag, useChangelogEntryCap } from "./notion/entry-cap";
import { EntryDocument } from "./notion/EntryDocument";
import { activeMembers, memberName } from "./notion/EntryProperties";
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
    isPinned?: boolean;
    isFeatured?: boolean;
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
  // A new entry on a free plan whose entries are all used can't be saved: it waits, and Save opens the plans.
  const cap = useChangelogEntryCap(mode === "create" && !entryId ? workspaceSlug : "");
  const capFull = cap.full;
  const [plansOpen, setPlansOpen] = useState(false);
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
  const [flags, setFlags] = useState<ChangelogFlags>({
    isPinned: Boolean(initialData?.isPinned),
    isFeatured: Boolean(initialData?.isFeatured),
  });
  const flagsRef = useRef(flags);
  flagsRef.current = flags;
  /** Flags save at once, apart from the text, and the row behind follows straight away. */
  const changeFlags = useCallback(
    async (patch: ChangelogFlags) => {
      if (!entryId) return;
      const before = flagsRef.current;
      const next = { ...before, ...patch };
      setFlags(next);
      peek?.onSaved(entryId, patch);
      try {
        const response = await client.changelog.entriesUpdate.$post({ slug: workspaceSlug, entryId, ...patch });
        if (!response.ok) throw new Error("Could not save the flag");
      } catch {
        setFlags(before);
        peek?.onSaved(entryId, before);
        toast.error("Could not save the flag");
      }
    },
    [entryId, peek, workspaceSlug],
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
    autoSaveSuspended: isAiGenerating || capFull,
    quiet: true,
    saveOnLeave: true,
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
  const images = useEditorImages(workspaceSlug, handleImageUpload);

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
    />
  ) : null;

  const editor = (
    <FeedEditor
      ref={editorRef}
      initialContent={initialData?.content}
      placeholder="Press / for commands"
      className="min-h-full"
      mentionSuggestions={mentionSuggestions}
      images={images}
      // The side peek has no assistant; "Ask AI" in its bar opens the full page.
      additionalSlashSuggestions={peek ? undefined : additionalSlashSuggestions}
      onAiSelection={peek ? undefined : openAiForSelection}
      onUpdate={() => setIsDirty(true)}
    />
  );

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
      onSave={() => (capFull ? setPlansOpen(true) : void saveWithCheck())}
      notice={capFull ? <EntryCapTag workspaceSlug={workspaceSlug} count={cap.count} limit={cap.limit} /> : null}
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
        if (capFull) return setPlansOpen(true);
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
        if (next && capFull) return setPlansOpen(true);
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
        if (next && capFull) return setPlansOpen(true);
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
      flags={entryId ? flags : undefined}
      onFlagsChange={entryId ? changeFlags : undefined}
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
      {capFull ? (
        <Pricing slug={workspaceSlug} collapsed={false} plan="free" open={plansOpen} onOpenChange={setPlansOpen} />
      ) : null}
    </div>
  );
}

export default ChangelogEditor;
