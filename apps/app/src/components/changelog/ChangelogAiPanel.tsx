"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from "react";
import {
  ArrowLeft,
  CaretDownIcon,
  History as HistoryIcon,
  Plus,
  PanelIcon,
} from "@/components/global/icons";

import { motion } from "framer-motion";
import { usePanelResize } from "@/hooks/usePanelResize";
import { Resizer } from "@/components/global/resizer";
import { toast } from "sonner";
import { Button } from "@featul/ui/components/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@featul/ui/components/tooltip";
import { cn } from "@featul/ui/lib/utils";
import { PANEL_ARIA_SHORTCUTS } from "@/hooks/shortcut";
import { PanelShortcutKeys } from "@/components/global/keys";
import type {
  EditorTextSelection,
  FeedEditorRef,
} from "@/components/editor/editor";
import { useAiSourcePosts } from "@/features/changelog/hooks/useAiSourcePosts";
import { runChangelogAiStream } from "@/features/changelog/hooks/useChangelogAiStream";
import type { AiChatMessage } from "@/features/changelog/types";
import type { AiSourcePost } from "./AiSourcePostItem";
import type { WorkspaceTag } from "@/types/changelog";
import { Actions, type AssistantAction } from "./assistant/actions";
import { Composer } from "./assistant/composer";
import { ConversationHistory } from "./assistant/history";
import { Messages, type AssistantMessage } from "./assistant/messages";
import { resolveTagSelection } from "./assistant/tags";
import { getRetryPrompt } from "./assistant/retry";
import {
  assistantCopy,
  getAtQuery,
  nextId,
  QUIET_STARTERS,
  STARTERS,
  type AtQuery,
} from "./assistant/config";
import { Attachments, Sources, type SourceItem } from "./assistant/sources";
import { PromptBox } from "./assistant/prompt-box";
import { RequestMenu } from "./assistant/request-menu";
import { Starters } from "./assistant/starters";
import {
  findMentions,
  isSettled,
  WEEK_MENTION,
  writeMention,
} from "@/lib/changelog/mentions";
import { getTagDecision, getTagRemovalDecision } from "./assistant/decisions";
import { extractGithubUrls, isWithinPastWeek } from "./ai/intent";
import {
  clearChangelogAiChat,
  loadChangelogAiChat,
  saveChangelogAiChat,
} from "./ai/persist";
import { getPublishCheckIssues } from "./ai/publishCheck";
import {
  deleteChangelogAiConversation,
  getChangelogAiConversation,
  listChangelogAiConversations,
  saveChangelogAiConversation,
  type ChangelogAiConversationSummary,
  type ChangelogAiHistoryMessage,
} from "@/features/changelog/history";
import { ActionTooltip } from "@/components/global/ActionTooltip";

type PendingPrompt = {
  text: string;
  attachFeedback?: boolean;
  attachThisWeek?: boolean;
  publishCheck?: boolean;
};

type EditorSnapshot = {
  content: ReturnType<FeedEditorRef["getContent"]>;
  markdown: string;
  title: string;
  tags: string[];
  summary: string;
};

function conversationTitle(messages: AssistantMessage[]) {
  const firstUserMessage = messages.find(
    (message) => message.role === "user" && message.content.trim(),
  );
  if (!firstUserMessage) return "New conversation";
  const title = firstUserMessage.content.replace(/\s+/g, " ").trim();
  return title.length > 72 ? `${title.slice(0, 69)}...` : title;
}

function persistedMessages(
  messages: AssistantMessage[],
): ChangelogAiHistoryMessage[] {
  return messages
    .filter(
      (message) =>
        message.status !== "pending" && message.status !== "streaming",
    )
    .slice(-24)
    .map((message) => ({
      id: message.id,
      role: message.role,
      content: message.content,
      attachedTitles: message.attachedTitles,
      status: message.status === "error" ? "error" : undefined,
      activity: message.activity,
      durationMs: message.durationMs,
      suggestedTags: message.suggestedTags,
      effect: message.effect,
    }));
}

interface ChangelogAiPanelProps {
  open: boolean;
  initialWidth?: number;
  onOpenChange: (open: boolean) => void;
  workspaceSlug: string;
  entryId?: string;
  title: string;
  setTitle: (value: string) => void;
  summary: string;
  setSummary: (value: string) => void;
  selectedTags: string[];
  setSelectedTags: (value: string[]) => void;
  availableTags: WorkspaceTag[];
  onAvailableTagsChange?: (value: WorkspaceTag[]) => void;
  coverImage?: string | null;
  editorRef: RefObject<FeedEditorRef | null>;
  setIsDirty: (value: boolean) => void;
  onGeneratingChange?: (generating: boolean) => void;
  pendingPrompt?: PendingPrompt | null;
  onPendingPromptHandled?: () => void;
  composerFocusRequest?: number;
  /** The classic dashboard keeps the panel as it was before the redesign. */
  classic?: boolean;
}

export function ChangelogAiPanel({
  open,
  initialWidth,
  onOpenChange,
  workspaceSlug,
  entryId,
  title,
  setTitle,
  summary,
  setSummary,
  selectedTags,
  setSelectedTags,
  availableTags,
  coverImage,
  editorRef,
  setIsDirty,
  onGeneratingChange,
  pendingPrompt,
  onPendingPromptHandled,
  composerFocusRequest = 0,
  classic = false,
}: ChangelogAiPanelProps) {
  const resize = usePanelResize(open, "assistant", initialWidth);
  const [historyReady, setHistoryReady] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<
    ChangelogAiConversationSummary[]
  >([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [selectedPostIds, setSelectedPostIds] = useState<string[]>([]);
  const [pendingTagNames, setPendingTagNames] = useState<string[]>([]);
  const [selectionContext, setSelectionContext] =
    useState<EditorTextSelection | null>(null);
  const [mention, setMention] = useState<AtQuery | null>(null);
  const [mentionIndex, setMentionIndex] = useState(0);
  const [undoSnapshot, setUndoSnapshot] = useState<EditorSnapshot | null>(null);
  const [busyLabel, setBusyLabel] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const mentionRef = useRef<AtQuery | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const undoSnapshotRef = useRef<EditorSnapshot | null>(null);
  const conversationIdRef = useRef<string | null>(null);
  const conversationEntryIdRef = useRef<string | null>(null);
  const conversationEpochRef = useRef(0);
  const syncPromiseRef = useRef<Promise<string | null> | null>(null);
  const { sourcePosts, isLoadingPosts } = useAiSourcePosts(workspaceSlug, open);

  const currentDraftRef = useRef({
    title,
    summary,
    tags: selectedTags,
    availableTags,
  });
  currentDraftRef.current = {
    title,
    summary,
    tags: selectedTags,
    availableTags,
  };
  mentionRef.current = mention;

  useEffect(() => {
    let cancelled = false;
    const stored = loadChangelogAiChat(workspaceSlug, entryId);
    if (stored) {
      setMessages(stored.messages);
      setSelectedPostIds(stored.selectedPostIds);
      setPendingTagNames(stored.pendingTagNames);
      setConversationId(stored.conversationId ?? null);
      conversationIdRef.current = stored.conversationId ?? null;
    }

    const loadHistory = async () => {
      setIsHistoryLoading(true);
      try {
        const nextConversations =
          await listChangelogAiConversations(workspaceSlug);
        if (cancelled) return;
        setConversations(nextConversations);

        const hasUnsyncedLocalChat = Boolean(
          stored?.messages.length && !stored.conversationId,
        );
        const preferredId =
          stored?.conversationId ||
          (!hasUnsyncedLocalChat
            ? nextConversations.find(
                (conversation) => conversation.entryId === (entryId ?? null),
              )?.id
            : undefined);

        if (preferredId) {
          try {
            const conversation = await getChangelogAiConversation(
              workspaceSlug,
              preferredId,
            );
            if (cancelled) return;
            setMessages(conversation.messages);
            setSelectedPostIds(conversation.selectedPostIds);
            setPendingTagNames(conversation.pendingTagNames);
            setConversationId(conversation.id);
            conversationIdRef.current = conversation.id;
            conversationEntryIdRef.current = conversation.entryId;
          } catch {
            if (stored?.conversationId === preferredId) {
              setConversationId(null);
              conversationIdRef.current = null;
            }
          }
        }
      } catch {
        // Local browser persistence remains available if history is offline.
      } finally {
        if (!cancelled) {
          setHistoryReady(true);
          setIsHistoryLoading(false);
        }
      }
    };

    void loadHistory();
    return () => {
      cancelled = true;
    };
  }, [workspaceSlug, entryId]);

  useEffect(() => {
    if (!open || !historyReady) return;
    saveChangelogAiChat(workspaceSlug, entryId, {
      conversationId: conversationId ?? undefined,
      messages,
      selectedPostIds,
      pendingTagNames,
    });
  }, [
    open,
    historyReady,
    workspaceSlug,
    entryId,
    conversationId,
    messages,
    selectedPostIds,
    pendingTagNames,
  ]);

  const syncConversation = useCallback(() => {
    if (syncPromiseRef.current) return syncPromiseRef.current;

    const stableMessages = persistedMessages(messages);
    if (stableMessages.length === 0) {
      return Promise.resolve(null);
    }

    const requestConversationId = conversationIdRef.current;
    const requestEpoch = conversationEpochRef.current;
    const promise = saveChangelogAiConversation({
      slug: workspaceSlug,
      conversationId: requestConversationId ?? undefined,
      entryId:
        !requestConversationId ||
        (entryId && conversationEntryIdRef.current === null)
          ? (entryId ?? null)
          : undefined,
      title: conversationTitle(messages),
      messages: stableMessages,
      selectedPostIds,
      pendingTagNames,
    })
      .then(({ conversation, summary }) => {
        if (conversationEpochRef.current !== requestEpoch) {
          return conversation.id;
        }

        conversationIdRef.current = conversation.id;
        conversationEntryIdRef.current = conversation.entryId;
        setConversationId(conversation.id);
        setConversations((current) => [
          summary,
          ...current.filter((item) => item.id !== summary.id),
        ]);
        saveChangelogAiChat(workspaceSlug, entryId, {
          conversationId: conversation.id,
          messages: stableMessages,
          selectedPostIds,
          pendingTagNames,
        });
        return conversation.id;
      })
      .catch(() => null)
      .finally(() => {
        if (syncPromiseRef.current === promise) {
          syncPromiseRef.current = null;
        }
      });

    syncPromiseRef.current = promise;
    return promise;
  }, [workspaceSlug, entryId, messages, selectedPostIds, pendingTagNames]);

  useEffect(() => {
    if (!open || !historyReady || isLoading || messages.length === 0) return;
    const timer = window.setTimeout(() => {
      void syncConversation();
    }, 800);
    return () => window.clearTimeout(timer);
  }, [
    open,
    historyReady,
    isLoading,
    messages,
    selectedPostIds,
    pendingTagNames,
    syncConversation,
  ]);

  const completedThisWeek = useMemo(
    () =>
      sourcePosts.filter(
        (post) =>
          (post.roadmapStatus || "").toLowerCase() === "completed" &&
          isWithinPastWeek(post.updatedAt || post.publishedAt),
      ),
    [sourcePosts],
  );

  const filteredPosts = useMemo(() => {
    if (!mention) return sourcePosts;
    const query = mention.query.trim().toLowerCase();
    if (!query) return sourcePosts;
    return sourcePosts.filter((post) => {
      const haystack = `${post.title} ${post.githubUrl ?? ""}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [mention, sourcePosts]);

  // Requests are written into the message itself in the new design.
  const mentionNames = useMemo(
    () =>
      classic
        ? []
        : [
            ...(completedThisWeek.length > 0 ? [WEEK_MENTION] : []),
            ...sourcePosts.map((post) => post.title),
          ],
    [classic, completedThisWeek, sourcePosts],
  );

  /** The requests a message names, in the order it names them. */
  const mentionedPostIds = (text: string) => {
    const ids = findMentions(text, mentionNames).flatMap(({ name }) => {
      if (name === WEEK_MENTION) {
        return completedThisWeek.map((post) => post.id);
      }
      const matches = sourcePosts.filter(
        (post) => post.title.toLowerCase() === name.toLowerCase(),
      );
      const chosen =
        matches.find((post) => selectedPostIds.includes(post.id)) ?? matches[0];
      return chosen ? [chosen.id] : [];
    });
    // The server reads at most twenty.
    return Array.from(new Set(ids)).slice(0, 20);
  };

  const completedPosts = filteredPosts.filter(
    (post) => (post.roadmapStatus || "").toLowerCase() === "completed",
  );
  const progressPosts = filteredPosts.filter(
    (post) => (post.roadmapStatus || "").toLowerCase() !== "completed",
  );

  const mentionItems = useMemo(() => {
    const items: SourceItem[] = [];
    if (mention && !mention.query.trim() && completedThisWeek.length > 0) {
      items.push({ kind: "week" });
    }
    for (const post of filteredPosts) {
      items.push({ kind: "post", post });
    }
    return items;
  }, [mention, completedThisWeek, filteredPosts]);

  const captureSnapshot = useCallback(() => {
    const snapshot = {
      content: editorRef.current?.getContent(),
      markdown: editorRef.current?.getMarkdown() ?? "",
      title: currentDraftRef.current.title,
      tags: currentDraftRef.current.tags,
      summary: currentDraftRef.current.summary,
    };
    undoSnapshotRef.current = snapshot;
    setUndoSnapshot(snapshot);
  }, [editorRef]);

  const restoreSnapshot = useCallback(() => {
    const snapshot = undoSnapshotRef.current;
    if (!snapshot) return;
    if (snapshot.content) editorRef.current?.setContent(snapshot.content);
    else editorRef.current?.setContentFromMarkdown(snapshot.markdown);
    setTitle(snapshot.title);
    setSummary(snapshot.summary);
    setSelectedTags(snapshot.tags);
    undoSnapshotRef.current = null;
    setUndoSnapshot(null);
    setIsDirty(true);
  }, [editorRef, setIsDirty, setSelectedTags, setTitle, setSummary]);

  useEffect(() => {
    setMentionIndex(0);
  }, [mention?.query, mentionItems.length]);

  useEffect(() => {
    if (!open) {
      if (
        document
          .getElementById("changelog-assistant")
          ?.contains(document.activeElement)
      ) {
        document.getElementById("assistant-panel-toggle")?.focus();
      }
      return;
    }
    const frame = window.requestAnimationFrame(() => {
      setSelectionContext(editorRef.current?.getTextSelection() ?? null);
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open, composerFocusRequest, editorRef]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "z" &&
        !event.shiftKey
      ) {
        const target = event.target as HTMLElement | null;
        const inEditor = Boolean(target?.closest(".ProseMirror"));
        if (!inEditor && undoSnapshot) {
          event.preventDefault();
          restoreSnapshot();
        }
        return;
      }

      if (event.key !== "Escape") return;
      // An open menu has already taken this one.
      if (!classic && event.defaultPrevented) return;
      event.preventDefault();
      if (mentionRef.current) {
        setMention(null);
        return;
      }
      if (!classic && abortRef.current) {
        abortRef.current.abort();
        return;
      }
      onOpenChange(false);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange, restoreSnapshot, undoSnapshot, classic]);

  useEffect(() => {
    if (!open) return;
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages, isLoading, open]);

  const updateMention = (value: string, caret: number) => {
    const next = getAtQuery(value, caret);
    setMention(
      next && !isSettled(value, next.start, caret, mentionNames) ? next : null,
    );
  };

  const resolveWorkspaceTags = (names?: string[]) => {
    const availableByName = new Map(
      availableTags.map((tag) => [tag.name.trim().toLowerCase(), tag]),
    );
    const resolved = new Map<string, WorkspaceTag>();
    for (const value of names ?? []) {
      const tag = availableByName.get(value.trim().toLowerCase());
      if (tag) resolved.set(tag.id, tag);
    }
    return Array.from(resolved.values()).slice(0, 4);
  };

  const applyWorkspaceTags = (names: string[]) => {
    const tags = resolveWorkspaceTags(names);
    if (tags.length === 0) return [];
    captureSnapshot();
    setSelectedTags(
      Array.from(new Set([...selectedTags, ...tags.map((tag) => tag.id)])),
    );
    setIsDirty(true);
    return tags.map((tag) => tag.name);
  };

  const insertPostMention = (post: AiSourcePost) => {
    const field = inputRef.current;
    const caret = field?.selectionStart ?? prompt.length;
    const active = mention ?? getAtQuery(prompt, caret);
    if (!active) return;

    if (!classic) {
      placeMention(active.start, caret, post.title);
      setSelectedPostIds((current) =>
        current.includes(post.id) ? current : [...current, post.id],
      );
      return;
    }

    const nextValue = `${prompt.slice(0, active.start)}${prompt.slice(caret).replace(/^\s*/, " ")}`;
    setPrompt(nextValue.trimStart());
    setSelectedPostIds((current) =>
      current.includes(post.id) ? current : [...current, post.id],
    );
    setMention(null);

    window.requestAnimationFrame(() => {
      const nextCaret = Math.min(active.start, nextValue.length);
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(nextCaret, nextCaret);
    });
  };

  const placeMention = (start: number, end: number, name: string) => {
    const next = writeMention(prompt, start, end, name);
    setPrompt(next.text);
    setMention(null);
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(next.caret, next.caret);
    });
  };

  const attachWeekPosts = () => {
    if (!classic) {
      const caret = inputRef.current?.selectionStart ?? prompt.length;
      const active = mention ?? getAtQuery(prompt, caret);
      if (active) placeMention(active.start, caret, WEEK_MENTION);
      return;
    }
    const ids = completedThisWeek.map((post) => post.id);
    setSelectedPostIds((current) => Array.from(new Set([...current, ...ids])));
    setMention(null);
    if (!prompt.trim()) {
      setPrompt(
        "Draft this week's changelog from the attached completed posts.",
      );
    }
  };

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isLoading) return;
    const postIds = classic ? selectedPostIds : mentionedPostIds(text);

    if (mention) setMention(null);

    const selectedWorkspaceTags = availableTags.filter((tag) =>
      selectedTags.includes(tag.id),
    );
    const removal = getTagRemovalDecision(
      text,
      selectedWorkspaceTags.map((tag) => tag.name),
    );
    if (removal) {
      const userMessage: AssistantMessage = {
        id: nextId(),
        role: "user",
        content: text,
      };

      if (removal.kind === "ask") {
        const names = selectedWorkspaceTags
          .map((tag) => `“${tag.name}”`)
          .join(", ");
        setMessages((current) => [
          ...current,
          userMessage,
          {
            id: nextId(),
            role: "assistant",
            content:
              selectedWorkspaceTags.length > 0
                ? `Which tag would you like me to remove: ${names}?`
                : "This changelog is already untagged, so there is nothing to remove.",
          },
        ]);
        setPrompt("");
        return;
      }

      const namesToRemove =
        removal.kind === "removeAll"
          ? selectedWorkspaceTags.map((tag) => tag.name)
          : removal.names;
      const normalizedNames = new Set(
        namesToRemove.map((name) => name.trim().toLowerCase()),
      );
      const removedTags = selectedWorkspaceTags.filter((tag) =>
        normalizedNames.has(tag.name.trim().toLowerCase()),
      );

      if (removedTags.length > 0) {
        captureSnapshot();
        const removedIds = new Set(removedTags.map((tag) => tag.id));
        setSelectedTags(selectedTags.filter((id) => !removedIds.has(id)));
        setIsDirty(true);
      }

      const tagList = removedTags.map((tag) => `“${tag.name}”`).join(", ");
      setMessages((current) => [
        ...current,
        userMessage,
        {
          id: nextId(),
          role: "assistant",
          content:
            removedTags.length > 0
              ? removal.kind === "removeAll"
                ? "Removed all tags."
                : `Removed ${tagList}.`
              : "This entry is already untagged.",
          effect:
            removedTags.length > 0
              ? `${removedTags.length} tag${removedTags.length === 1 ? "" : "s"} removed`
              : undefined,
        },
      ]);
      setPendingTagNames([]);
      setPrompt("");
      return;
    }

    if (pendingTagNames.length > 0) {
      const decision = getTagDecision(text, pendingTagNames);
      if (decision) {
        const userMessage: AssistantMessage = {
          id: nextId(),
          role: "user",
          content: text,
        };
        if (decision.kind === "decline") {
          setMessages((current) => [
            ...current,
            userMessage,
            {
              id: nextId(),
              role: "assistant",
              content: "Okay, I'll leave the tags as they are.",
            },
          ]);
          setPendingTagNames([]);
          setPrompt("");
          return;
        }

        const applied = applyWorkspaceTags(decision.names);
        const tagList = applied.map((name) => `“${name}”`).join(", ");
        setMessages((current) => [
          ...current,
          userMessage,
          {
            id: nextId(),
            role: "assistant",
            content:
              applied.length > 0
                ? `Added ${tagList}.`
                : "Those tags are no longer available in this workspace.",
            effect:
              applied.length > 0
                ? `${applied.length} tag${applied.length === 1 ? "" : "s"} added`
                : undefined,
          },
        ]);
        setPendingTagNames([]);
        setPrompt("");
        return;
      }
    }

    if (
      /attached shipped feedback/i.test(text) &&
      postIds.length === 0 &&
      sourcePosts.length > 0
    ) {
      setPrompt(text.endsWith("@") ? text : `${text} @`);
      setMention({
        start: text.endsWith("@") ? text.length - 1 : text.length + 1,
        query: "",
      });
      toast.info("Type @ and pick a post, then send.");
      return;
    }

    const contentMarkdown = editorRef.current?.getMarkdown();
    const hadContent = Boolean(contentMarkdown?.trim());
    const textSelection: EditorTextSelection | null =
      selectionContext ?? editorRef.current?.getTextSelection() ?? null;
    const selectionMarkdown = textSelection?.text ?? "";
    const intent = "conversation" as const;
    const originalDocument = JSON.stringify(editorRef.current?.getContent());
    const availableTagNames = availableTags.map((tag) => tag.name);
    const history: AiChatMessage[] = messages
      .filter((message) => !message.status && message.content.trim())
      .slice(-20)
      .map((message) => ({
        role: message.role,
        content: message.content.slice(0, 4000),
      }));
    const attachedPosts = sourcePosts.filter((post) =>
      postIds.includes(post.id),
    );
    const githubUrls = Array.from(
      new Set([
        ...extractGithubUrls(text),
        ...attachedPosts
          .map((post) => post.githubUrl)
          .filter((url): url is string => Boolean(url)),
      ]),
    ).filter((url) => {
      try {
        return Boolean(new URL(url));
      } catch {
        return false;
      }
    });

    const userMessage: AssistantMessage = {
      id: nextId(),
      role: "user",
      content: text,
      attachedTitles: attachedPosts.map((post) => post.title),
    };
    const assistantId = nextId();
    const startedAt = Date.now();

    setMessages((current) => [
      ...current,
      userMessage,
      {
        id: assistantId,
        role: "assistant",
        content: "",
        status: "pending",
        phase: "reading",
        activity: intent,
        startedAt,
      },
    ]);
    setPrompt("");
    if (!classic && postIds.length > 0) setSelectedPostIds(postIds);
    setBusyLabel(
      textSelection
        ? "Rewriting the selection…"
        : postIds.length > 0
          ? "Writing from your requests…"
          : (QUIET_STARTERS.find((starter) => starter.prompt === text)?.busy ??
            "Working on it…"),
    );
    setIsLoading(true);
    onGeneratingChange?.(true);

    const controller = new AbortController();
    abortRef.current = controller;
    const planningTimer = window.setTimeout(() => {
      setMessages((current) =>
        current.map((message) =>
          message.id === assistantId && message.status === "pending"
            ? { ...message, phase: "planning" }
            : message,
        ),
      );
    }, 450);

    try {
      let appliedTitle: string | undefined;
      let replyText: string | undefined;
      let suggestedTags: string[] | undefined;
      let effect: string | undefined;

      await runChangelogAiStream(
        {
          slug: workspaceSlug,
          action: "chat",
          prompt: text,
          title,
          summary,
          contentMarkdown: contentMarkdown || undefined,
          sourcePostIds: postIds.length > 0 ? postIds : undefined,
          messages: history.length > 0 ? history : undefined,
          intent,
          selectionMarkdown:
            intent === "conversation"
              ? selectionMarkdown || undefined
              : undefined,
          githubUrls: githubUrls.length > 0 ? githubUrls : undefined,
          availableTagNames,
          selectedTagNames: selectedWorkspaceTags.map((tag) => tag.name),
          pendingTagNames,
        },
        {
          signal: controller.signal,
          onStatus: (phase) => {
            if (phase === "generating") {
              window.clearTimeout(planningTimer);
              setMessages((current) =>
                current.map((message) =>
                  message.id === assistantId && message.status === "pending"
                    ? { ...message, phase: "planning" }
                    : message,
                ),
              );
            }
          },
          onComplete: (result) => {
            replyText = result.reply || replyText;
            suggestedTags = result.suggestedTags;
            const nextTagIds =
              result.tagNames === undefined
                ? undefined
                : resolveTagSelection(
                    result.tagNames,
                    currentDraftRef.current.availableTags,
                  );
            const changesTags = nextTagIds !== undefined;
            const changesBody = result.contentMarkdown !== undefined;
            const changesSelection = result.selectionMarkdown !== undefined;
            const changesTitle = result.title !== undefined;
            const changesSummary = result.summary !== undefined;
            if (
              !changesBody &&
              !changesSelection &&
              !changesTitle &&
              !changesSummary &&
              !changesTags
            )
              return;

            const editor = editorRef.current;
            const changesText =
              changesBody || changesSelection || changesTitle || changesSummary;
            if (
              !editor ||
              (changesText &&
                (JSON.stringify(editor.getContent()) !== originalDocument ||
                  currentDraftRef.current.title !== title ||
                  currentDraftRef.current.summary !== summary)) ||
              (changesTags &&
                (currentDraftRef.current.tags.length !== selectedTags.length ||
                  currentDraftRef.current.tags.some(
                    (id) => !selectedTags.includes(id),
                  )))
            ) {
              throw new Error(
                "Your draft changed while I was responding. Please send the request again so I can work with your latest version.",
              );
            }
            // Capture undo only for a validated, complete edit, never for a chat reply.
            captureSnapshot();
            if (changesSelection) {
              if (
                !textSelection ||
                !editor.replaceTextRangeWithMarkdown(
                  textSelection,
                  result.selectionMarkdown!,
                )
              ) {
                throw new Error(
                  "The selected text changed before the edit finished. Select it again and retry.",
                );
              }
              setSelectionContext(null);
            } else if (changesBody) {
              if (result.edits?.length) {
                if (!editor.applyMarkdownEdits(result.edits)) {
                  throw new Error(
                    "I could not safely apply that edit to the current formatting. Your draft has not changed.",
                  );
                }
              } else {
                editor.setContentFromMarkdown(result.contentMarkdown!);
              }
              setSelectionContext(null);
            }
            if (changesTitle) {
              appliedTitle = result.title;
              setTitle(result.title!);
            }
            if (changesSummary) setSummary(result.summary!);
            if (nextTagIds !== undefined) {
              setSelectedTags(nextTagIds);
              setPendingTagNames([]);
            }
            effect = changesSelection
              ? "Selection updated"
              : changesBody
                ? "Draft updated"
                : changesTitle
                  ? "Title updated"
                  : changesSummary
                    ? "Summary updated"
                    : "Tags updated";
            setIsDirty(true);
          },
          onReplyDelta: (reply) => {
            setMessages((current) =>
              current.map((message) =>
                message.id === assistantId
                  ? {
                      ...message,
                      content: reply,
                      status: "streaming",
                      phase: "writing",
                    }
                  : message,
              ),
            );
          },
        },
      );

      const resolvedSuggestions = resolveWorkspaceTags(suggestedTags).map(
        (tag) => tag.name,
      );
      if (suggestedTags !== undefined) setPendingTagNames(resolvedSuggestions);

      setMessages((current) =>
        current.map((message) =>
          message.id === assistantId
            ? {
                ...message,
                status: undefined,
                phase: undefined,
                durationMs: Date.now() - startedAt,
                content: assistantCopy({
                  intent,
                  hadContent,
                  title: appliedTitle,
                  sourceCount: postIds.length,
                  reply: replyText,
                  suggestedTags: resolvedSuggestions,
                  selectedTagNames: selectedWorkspaceTags.map(
                    (tag) => tag.name,
                  ),
                }),
                suggestedTags:
                  resolvedSuggestions.length > 0
                    ? resolvedSuggestions
                    : undefined,
                activity:
                  effect === "Tags updated"
                    ? "tags"
                    : effect
                      ? textSelection
                        ? "patch"
                        : "rewrite"
                      : "ask",
                effect,
              }
            : message,
        ),
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setMessages((current) =>
          current.map((message) =>
            message.id === assistantId
              ? { ...message, status: undefined, content: "Stopped." }
              : message,
          ),
        );
      } else {
        const msg =
          err instanceof Error ? err.message : "Failed to run AI assist";
        toast.error(msg);
        setMessages((current) =>
          current.map((message) =>
            message.id === assistantId
              ? { ...message, status: "error", content: msg }
              : message,
          ),
        );
      }
    } finally {
      window.clearTimeout(planningTimer);
      abortRef.current = null;
      setIsLoading(false);
      onGeneratingChange?.(false);
    }
  };

  const runPublishCheck = (text: string) => {
    const issues = getPublishCheckIssues({
      title,
      contentMarkdown: editorRef.current?.getMarkdown(),
      coverImage,
      attachedPostTitles: sourcePosts
        .filter((post) => selectedPostIds.includes(post.id))
        .map((post) => post.title),
    });
    const local = issues.length
      ? `I found a few things worth checking before you publish:\n${issues.map((issue) => `• ${issue}`).join("\n")}`
      : "The basic checks look good. I will take a closer look at the writing and structure now.";
    setMessages((current) => [
      ...current,
      {
        id: nextId(),
        role: "assistant",
        content: local,
      },
    ]);
    void sendMessage(text);
  };

  const pendingActionsRef = useRef({
    attachWeekPosts,
    runPublishCheck,
    sendMessage,
  });
  pendingActionsRef.current = {
    attachWeekPosts,
    runPublishCheck,
    sendMessage,
  };

  useEffect(() => {
    if (!open || !historyReady || !pendingPrompt) return;
    onPendingPromptHandled?.();

    if (pendingPrompt.attachThisWeek) {
      if (!classic) {
        setPrompt(`Draft this week's changelog from @${WEEK_MENTION} `);
        return;
      }
      pendingActionsRef.current.attachWeekPosts();
      setPrompt(pendingPrompt.text);
      return;
    }

    if (pendingPrompt.publishCheck) {
      pendingActionsRef.current.runPublishCheck(pendingPrompt.text);
      return;
    }

    if (pendingPrompt.attachFeedback) {
      const next = pendingPrompt.text.endsWith("@")
        ? pendingPrompt.text
        : `${pendingPrompt.text} @`;
      setPrompt(next);
      setMention({ start: next.lastIndexOf("@"), query: "" });
      window.requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.setSelectionRange(next.length, next.length);
      });
      return;
    }

    void pendingActionsRef.current.sendMessage(pendingPrompt.text);
  }, [open, historyReady, pendingPrompt, onPendingPromptHandled, classic]);

  const handleInputKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (mention) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeAttachment();
        return;
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setMentionIndex((index) =>
          mentionItems.length === 0 ? 0 : (index + 1) % mentionItems.length,
        );
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setMentionIndex((index) =>
          mentionItems.length === 0
            ? 0
            : (index - 1 + mentionItems.length) % mentionItems.length,
        );
        return;
      }
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        const item = mentionItems[mentionIndex];
        if (item?.kind === "week") attachWeekPosts();
        else if (item?.kind === "post") insertPostMention(item.post);
        return;
      }
      if (event.key === "Tab") {
        event.preventDefault();
        const item = mentionItems[mentionIndex];
        if (item?.kind === "week") attachWeekPosts();
        else if (item?.kind === "post") insertPostMention(item.post);
        return;
      }
    }

    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage(prompt);
      return;
    }

    if (event.key === "Backspace" && !event.metaKey && !event.altKey) {
      const { selectionStart, selectionEnd } = event.currentTarget;
      if (selectionStart !== selectionEnd) return;
      const named = findMentions(prompt, mentionNames).find(
        (item) => item.end === selectionStart,
      );
      if (!named) return;
      event.preventDefault();
      setPrompt(prompt.slice(0, named.start) + prompt.slice(named.end));
      setMention(null);
      window.requestAnimationFrame(() =>
        inputRef.current?.setSelectionRange(named.start, named.start),
      );
    }
  };

  const selectedPosts = sourcePosts.filter((post) =>
    selectedPostIds.includes(post.id),
  );

  const closeAttachment = () => {
    const activeMention = mentionRef.current;
    if (!activeMention) return;

    const mentionEnd = activeMention.start + activeMention.query.length + 1;
    const before = prompt.slice(0, activeMention.start).trimEnd();
    const after = prompt.slice(mentionEnd).trimStart();
    const next = before && after ? `${before} ${after}` : before || after;
    setPrompt(next);
    setMention(null);
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
      const caret = Math.min(activeMention.start, next.length);
      inputRef.current?.setSelectionRange(caret, caret);
    });
  };

  const runStarter = (starter: AssistantAction) => {
    const next = starter.attachFeedback
      ? `${starter.prompt} @`
      : starter.prompt;
    setPrompt(next);
    if (starter.attachFeedback) {
      setMention({
        start: next.lastIndexOf("@"),
        query: "",
      });
    }
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(next.length, next.length);
    });
  };

  const startAttachment = () => {
    if (mentionRef.current) {
      closeAttachment();
      return;
    }
    const next = prompt.trim() ? `${prompt.trimEnd()} @` : "@";
    setPrompt(next);
    setMention({ start: next.lastIndexOf("@"), query: "" });
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(next.length, next.length);
    });
  };

  const resetConversation = () => {
    abortRef.current?.abort();
    conversationEpochRef.current += 1;
    conversationIdRef.current = null;
    conversationEntryIdRef.current = null;
    setConversationId(null);
    setMessages([]);
    setSelectedPostIds([]);
    setPendingTagNames([]);
    setPrompt("");
    setSelectionContext(null);
    setMention(null);
    setUndoSnapshot(null);
    undoSnapshotRef.current = null;
    clearChangelogAiChat(workspaceSlug, entryId);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };

  const clearConversation = async () => {
    const hasMessages = persistedMessages(messages).length > 0;
    const savedConversationId = await syncConversation();
    if (hasMessages && !savedConversationId) {
      toast.error("Could not sync this conversation. Please try again.");
      return;
    }
    resetConversation();
    setHistoryOpen(false);
  };

  const selectConversation = async (nextConversationId: string) => {
    if (nextConversationId === conversationIdRef.current) {
      setHistoryOpen(false);
      return;
    }

    const hasMessages = persistedMessages(messages).length > 0;
    const savedConversationId = await syncConversation();
    if (hasMessages && !savedConversationId) {
      toast.error("Could not sync this conversation. Please try again.");
      return;
    }
    conversationEpochRef.current += 1;
    setIsHistoryLoading(true);
    try {
      const conversation = await getChangelogAiConversation(
        workspaceSlug,
        nextConversationId,
      );
      conversationIdRef.current = conversation.id;
      conversationEntryIdRef.current = conversation.entryId;
      setConversationId(conversation.id);
      setMessages(conversation.messages);
      setSelectedPostIds(conversation.selectedPostIds);
      setPendingTagNames(conversation.pendingTagNames);
      setPrompt("");
      setSelectionContext(null);
      setMention(null);
      setUndoSnapshot(null);
      undoSnapshotRef.current = null;
      saveChangelogAiChat(workspaceSlug, entryId, {
        conversationId: conversation.id,
        messages: conversation.messages,
        selectedPostIds: conversation.selectedPostIds,
        pendingTagNames: conversation.pendingTagNames,
      });
      setHistoryOpen(false);
    } catch {
      toast.error("Could not load that conversation");
    } finally {
      setIsHistoryLoading(false);
    }
  };

  const deleteConversation = async (deletedConversationId: string) => {
    try {
      await deleteChangelogAiConversation(workspaceSlug, deletedConversationId);
      setConversations((current) =>
        current.filter(
          (conversation) => conversation.id !== deletedConversationId,
        ),
      );
      if (deletedConversationId === conversationIdRef.current) {
        resetConversation();
      }
    } catch {
      toast.error("Could not delete that conversation");
    }
  };

  return (
    <motion.aside
      ref={resize.panelRef}
      style={resize.style}
      id="changelog-assistant"
      aria-label="AI assistant"
      aria-hidden={!open}
      inert={!open}
      data-state={open ? "open" : "closed"}
      className={cn(
        "fixed inset-0 z-40 overflow-hidden bg-background transition-[translate,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
        "lg:relative lg:inset-auto lg:z-10 lg:h-full lg:shrink-0 lg:transition-[width,opacity] lg:motion-reduce:transition-none",
        open
          ? "translate-x-0 opacity-100 lg:w-[var(--resizable-panel-width)]"
          : "pointer-events-none translate-x-full opacity-0 lg:w-0 lg:translate-x-0",
        resize.isResizing && "lg:transition-none",
      )}
    >
      <Resizer
        resize={resize}
        controls="changelog-assistant"
        label="Resize AI sidebar"
        className="hidden lg:flex"
      />
      <div className="flex h-full w-full flex-col lg:w-[var(--resizable-panel-width)] lg:border-l lg:border-border/60 dark:lg:border-white/10">
        <header className="flex min-h-12 shrink-0 items-center gap-2 px-3">
          {historyOpen ? (
            <ActionTooltip label="Back to conversation">
              <Button
                type="button"
                variant="plain"
                size="icon-sm"
                className="size-8 rounded-lg border-0 bg-transparent text-muted-foreground shadow-none before:hidden hover:bg-black/5 hover:text-foreground dark:hover:bg-white/[0.03]"
                onClick={() => setHistoryOpen(false)}
                aria-label="Back to conversation"
              >
                <ArrowLeft className="size-[18px]" />
              </Button>
            </ActionTooltip>
          ) : null}
          {classic || historyOpen ? (
            <h2 className="text-sm font-semibold">
              {historyOpen ? "History" : "Assistant"}
            </h2>
          ) : (
            <h2 className="min-w-0 text-sm font-semibold">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => setHistoryOpen(true)}
                className="flex h-8 max-w-full cursor-pointer items-center gap-1 rounded-[8px]! px-1 transition-colors hover:bg-black/5 disabled:cursor-default dark:hover:bg-white/[0.05]"
                title="Conversation history"
              >
                <span className="truncate">
                  {conversations.find((item) => item.id === conversationId)
                    ?.title ??
                    (messages.length > 0
                      ? conversationTitle(messages)
                      : "New chat")}
                </span>
                <CaretDownIcon className="size-3 shrink-0 text-muted-foreground" />
              </button>
            </h2>
          )}
          {historyOpen ? (
            <span className="shrink-0 rounded-lg bg-muted px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
              {conversations.length}
            </span>
          ) : null}
          <div className="ml-auto flex shrink-0 items-center gap-1">
            {classic && !historyOpen ? (
              <ActionTooltip label="Conversation history">
                <Button
                  type="button"
                  variant="plain"
                  size="icon-sm"
                  disabled={isLoading}
                  className="size-8 rounded-lg border-0 bg-transparent text-muted-foreground shadow-none before:hidden hover:bg-black/5 hover:text-foreground dark:hover:bg-white/[0.03]"
                  onClick={() => setHistoryOpen(true)}
                  aria-label="Conversation history"
                >
                  <HistoryIcon className="size-[18px]" />
                </Button>
              </ActionTooltip>
            ) : null}
            <ActionTooltip label="New conversation">
              <Button
                type="button"
                variant="plain"
                size="icon-sm"
                disabled={isLoading}
                className="size-8 rounded-lg border-0 bg-transparent text-muted-foreground shadow-none before:hidden hover:bg-black/5 hover:text-foreground dark:hover:bg-white/[0.03]"
                onClick={() => void clearConversation()}
                aria-label="New conversation"
              >
                <Plus className="size-[18px]" />
              </Button>
            </ActionTooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="plain"
                  size="icon-sm"
                  className="size-8 rounded-lg border-0 bg-transparent text-muted-foreground shadow-none before:hidden hover:bg-black/5 hover:text-foreground dark:hover:bg-white/[0.03]"
                  onClick={() => onOpenChange(false)}
                  aria-label="Hide AI assistant"
                  aria-keyshortcuts={PANEL_ARIA_SHORTCUTS}
                  aria-expanded={open}
                  aria-controls="changelog-assistant"
                >
                  <PanelIcon side="right" filled className="size-[18px]" />
                </Button>
              </TooltipTrigger>
              <TooltipContent
                side="bottom"
                sideOffset={6}
                className="flex items-center gap-2 px-2 py-1.5 text-xs font-medium"
              >
                <span>Hide AI assistant</span>
                <PanelShortcutKeys />
              </TooltipContent>
            </Tooltip>
          </div>
        </header>

        {historyOpen ? (
          <ConversationHistory
            conversations={conversations}
            activeId={conversationId}
            loading={isHistoryLoading}
            onSelect={(id) => void selectConversation(id)}
            onDelete={(id) => void deleteConversation(id)}
          />
        ) : (
          <>
            <div
              className="scrollbar-hide min-h-0 flex-1 overflow-y-auto"
              aria-busy={!historyReady}
            >
              {!historyReady ? (
                <div role="status" className="space-y-4 px-4 py-5">
                  <span className="sr-only">Loading conversation</span>
                  <div
                    aria-hidden="true"
                    className="ml-auto h-16 w-4/5 rounded-lg bg-muted/50"
                  />
                  <div aria-hidden="true" className="space-y-2">
                    <div className="h-3 w-2/3 rounded-lg bg-muted/50" />
                    <div className="h-3 w-full rounded-lg bg-muted/50" />
                    <div className="h-3 w-3/4 rounded-lg bg-muted/50" />
                  </div>
                </div>
              ) : messages.length === 0 && !classic ? (
                mention || selectionContext ? null : (
                  <Starters actions={QUIET_STARTERS} onSelect={runStarter} />
                )
              ) : messages.length === 0 ? (
                <div className="px-4 py-3">
                  <h3 className="text-sm font-medium">How can I help?</h3>
                  <p className="mt-1.5 text-sm font-light leading-relaxed text-muted-foreground/70">
                    I can correct wording, update selected text, improve
                    formatting, and create relevant tags from this changelog.
                  </p>
                </div>
              ) : (
                <Messages
                  messages={messages}
                  bottomRef={bottomRef}
                  mentionNames={classic ? undefined : mentionNames}
                  onUndo={
                    !classic && undoSnapshot ? restoreSnapshot : undefined
                  }
                  onAnswerTags={
                    !classic && pendingTagNames.length > 0 && !isLoading
                      ? (reply) => void sendMessage(reply)
                      : undefined
                  }
                  onRetry={(messageId) => {
                    const retryPrompt = getRetryPrompt(messages, messageId);
                    if (retryPrompt) void sendMessage(retryPrompt);
                  }}
                />
              )}
            </div>

            {classic ? (
              <div className="shrink-0 p-3 pt-1">
                <Attachments
                  posts={selectedPosts}
                  onRemove={(id) =>
                    setSelectedPostIds((current) =>
                      current.filter((postId) => postId !== id),
                    )
                  }
                />

                {historyReady &&
                messages.length === 0 &&
                !selectionContext &&
                !mention &&
                !prompt.trim() ? (
                  <div className="mb-2">
                    <p className="mb-2 text-[11px] font-light leading-relaxed text-muted-foreground/70">
                      Tip: Select text in the editor, then tell me how to change
                      it.
                    </p>
                    <Actions
                      actions={STARTERS}
                      disabled={isLoading}
                      onSelect={runStarter}
                    />
                  </div>
                ) : null}

                <div className="relative z-20">
                  {mention ? (
                    <Sources
                      query={mention.query}
                      isLoading={isLoadingPosts}
                      items={mentionItems}
                      selectedIndex={mentionIndex}
                      completedThisWeekCount={completedThisWeek.length}
                      completedPosts={completedPosts}
                      progressPosts={progressPosts}
                      onSelectWeek={attachWeekPosts}
                      onSelectPost={insertPostMention}
                      onHighlight={setMentionIndex}
                    />
                  ) : null}
                  <Composer
                    inputRef={inputRef}
                    value={prompt}
                    selectionText={selectionContext?.text}
                    attachmentOpen={Boolean(mention)}
                    isLoading={isLoading}
                    canUndo={Boolean(undoSnapshot)}
                    onChange={(value, caret) => {
                      setPrompt(value);
                      updateMention(value, caret);
                    }}
                    onClick={(event) => {
                      const field = event.currentTarget;
                      updateMention(
                        field.value,
                        field.selectionStart ?? field.value.length,
                      );
                    }}
                    onKeyUp={(event) => {
                      const field = event.currentTarget;
                      updateMention(
                        field.value,
                        field.selectionStart ?? field.value.length,
                      );
                    }}
                    onKeyDown={handleInputKeyDown}
                    onAttach={startAttachment}
                    onUndo={restoreSnapshot}
                    onSend={() => void sendMessage(prompt)}
                    onStop={() => abortRef.current?.abort()}
                  />
                </div>
              </div>
            ) : (
              <div className="relative z-20 shrink-0 p-3 pt-1">
                {mention ? (
                  <div className="absolute inset-x-3 top-1">
                    <RequestMenu
                      query={mention.query}
                      isLoading={isLoadingPosts}
                      items={mentionItems}
                      selectedIndex={mentionIndex}
                      weekCount={completedThisWeek.length}
                      onSelectWeek={attachWeekPosts}
                      onSelectPost={insertPostMention}
                      onHighlight={setMentionIndex}
                    />
                  </div>
                ) : null}
                <PromptBox
                  inputRef={inputRef}
                  value={prompt}
                  names={mentionNames}
                  selectionText={selectionContext?.text}
                  placeholder={
                    selectionContext
                      ? "How should this change?"
                      : messages.length > 0
                        ? "Ask for another change"
                        : "How can I help with this entry?"
                  }
                  menuOpen={Boolean(mention)}
                  busy={isLoading ? busyLabel : undefined}
                  actions={QUIET_STARTERS}
                  onAction={runStarter}
                  onChange={(value, caret) => {
                    setPrompt(value);
                    updateMention(value, caret);
                  }}
                  onClick={(event) => {
                    const field = event.currentTarget;
                    updateMention(
                      field.value,
                      field.selectionStart ?? field.value.length,
                    );
                  }}
                  onKeyUp={(event) => {
                    const field = event.currentTarget;
                    updateMention(
                      field.value,
                      field.selectionStart ?? field.value.length,
                    );
                  }}
                  onKeyDown={handleInputKeyDown}
                  // Shows the selection that will be sent along.
                  onFocus={() =>
                    setSelectionContext(
                      editorRef.current?.getTextSelection() ?? null,
                    )
                  }
                  onAttach={startAttachment}
                  onSend={() => void sendMessage(prompt)}
                  onStop={() => abortRef.current?.abort()}
                />
              </div>
            )}
          </>
        )}
      </div>
    </motion.aside>
  );
}

export default ChangelogAiPanel;
