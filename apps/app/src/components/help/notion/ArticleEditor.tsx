"use client";

import PeekDoor from "@/components/global/PeekDoor";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { client } from "@featul/api/client";
import { useSession } from "@featul/auth/client";
import { HELP_ORIGINAL_LOCALE, helpLocale } from "@featul/api/help/locales";
import { helpArticleMarkdown } from "@featul/api/help/markdown";
import type { MentionSuggestionItem } from "@featul/editor";
import { FeedEditor } from "@/components/editor/editor";
import { CaretDownIcon, Clock } from "@/components/global/icons";
import { EditFooter } from "@/components/requests/page/editable";
import { notion, peekBodyClass } from "@/components/requests/page/notion";
import { useArticleEditor } from "@/hooks/useArticleEditor";
import { useHelpImageUpload } from "@/hooks/useHelpArticle";
import { expectOk, helpTreeKey, useHelpTree, useRefreshHelpTree } from "@/hooks/useHelpTree";
import type { HelpTranslationRecord } from "@/hooks/useTranslationEditor";
import { fetchWorkspaceMembers } from "@/lib/team/client";
import { cn } from "@featul/ui/lib/utils";
import { ActionTooltip } from "@/components/global/ActionTooltip";
import { teamQueryKeys } from "@/lib/team/keys";
import { fetchWorkspaceBySlug, workspaceQueryKeys } from "@/lib/workspace/client";
import type {
  HelpAdminArticle,
  HelpAdminCollection,
  HelpAdminTree,
  HelpArticleLanguage,
  HelpArticleRecord,
  HelpPerson,
} from "../types";
import { CopyPageButton } from "@/components/subdomain/help/HelpCopyPage";
import { ArticleBar } from "./ArticleBar";
import { ArticleDocument } from "./ArticleDocument";
import { AuthorsValue } from "./authors";
import { ArticleAddresses } from "./addresses";
import { articleUrl } from "./bits";
import { LanguageFlag } from "./flags";
import { ArticleAnalyticsDoor } from "./analytics";
import { HistoryPanel, HistorySection, sameHistoryView, type HistoryView, type RestoreResult } from "./history";
import { LanguageMenu, LanguagesValue, type TranslateFrom } from "./languages";
import { TranslationEditor } from "./TranslationEditor";
import Pricing from "@/components/sidebar/pricing";
import { PublishCapTag, publishFull } from "./trends";

const barTextButton = cn(
  "flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-[6px] px-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring",
  notion.text,
  notion.hover,
);

/** The text in Notion's sizes; the editor's own rules cover the rest. */
export const articleProse =
  "[&_.ProseMirror]:border-none [&_.ProseMirror]:outline-none [&_.ProseMirror:focus]:ring-0 [&_.prose]:min-h-[120px] [&_.prose]:text-base [&_.prose]:leading-[26px] [&_.prose_h2]:mt-4 [&_.prose_h2]:mb-1.5 [&_.prose_h2]:text-xl [&_.prose_h2]:leading-7 [&_.prose_p]:my-1";

type ArticleEditorProps = {
  workspaceSlug: string;
  size: "page" | "peek";
  /** Unset for an article that doesn't exist yet. */
  record?: HelpArticleRecord;
  /** The article's row, for its numbers and author, and to follow changes made from the table. */
  item?: HelpAdminArticle;
  collections: HelpAdminCollection[];
  initialTitle?: string;
  initialCollectionId?: string | null;
  /** The first buttons of the bar. `flush` writes what is pending before leaving. */
  leading: (flush: () => Promise<unknown>) => ReactNode;
  onCreated?: (articleId: string) => void;
  onDeleted: () => void;
  /** Sections under the text, told how to save before going elsewhere. */
  after?: (state: {
    collectionId: string | null;
    flush: () => Promise<unknown>;
    /** The latest versions, to sit among those sections. */
    history: ReactNode;
  }) => ReactNode;
  /** Puts the bar and the scrolling text in the frame around them. */
  children: (parts: { bar: ReactNode; page: ReactNode }) => ReactNode;
};

/** One article being edited: the bar, its properties and its text. */
export function ArticleEditor({
  workspaceSlug,
  size,
  record,
  item,
  collections,
  initialTitle,
  initialCollectionId,
  leading,
  onCreated,
  onDeleted,
  after,
  children,
}: ArticleEditorProps) {
  const article = useArticleEditor({ workspaceSlug, record, initialTitle, initialCollectionId, onCreated });
  const { editorRef, id, status, collectionId, follow } = article;
  const upload = useHelpImageUpload(workspaceSlug);
  const refresh = useRefreshHelpTree(workspaceSlug);
  const { data: session } = useSession();
  const [focused, setFocused] = useState(false);


  // Published or moved from the table while open here.
  const rowStatus = item?.status;
  const rowCollection = item?.collectionId;
  const [followed, setFollowed] = useState({ status: rowStatus, collectionId: rowCollection });
  useEffect(() => {
    if (rowStatus === undefined || rowCollection === undefined) return;
    if (followed.status === rowStatus && followed.collectionId === rowCollection) return;
    setFollowed({ status: rowStatus, collectionId: rowCollection });
    // A row seen for the first time says nothing new.
    if (followed.status !== undefined) follow({ status: rowStatus, collectionId: rowCollection });
  }, [rowStatus, rowCollection, followed, follow]);

  const { data: members } = useQuery({
    queryKey: teamQueryKeys.members(workspaceSlug),
    queryFn: () => fetchWorkspaceMembers(workspaceSlug),
    staleTime: 30_000,
  });
  const mentions = useMemo<MentionSuggestionItem[]>(
    () =>
      (members ?? [])
        .filter((member) => member.userId)
        .map((member) => ({
          id: member.userId,
          label: member.name || member.email?.split("@")[0] || member.userId.slice(0, 8),
          email: member.email ?? null,
          avatarUrl: member.image ?? null,
        })),
    [members],
  );

  // On the free plan a draft says when every published spot is taken, before Publish is tried.
  const { data: workspace } = useQuery({
    queryKey: workspaceQueryKeys.bySlug(workspaceSlug),
    queryFn: () => fetchWorkspaceBySlug(workspaceSlug),
    staleTime: 60_000,
    refetchOnMount: false,
  });
  const { data: tree } = useHelpTree(workspaceSlug);
  const published = tree?.articles.filter((row) => row.status === "published").length ?? 0;
  const capTag =
    workspace?.plan === "free" && status === "draft" ? <PublishCapTag workspaceSlug={workspaceSlug} published={published} compact={size === "peek"} /> : null;
  // The bar's menu can't publish either: its Publish opens the plans.
  const publishLocked = workspace?.plan === "free" && status === "draft" && Boolean(tree) && publishFull(published);
  const [plansOpen, setPlansOpen] = useState(false);

  const queryClient = useQueryClient();
  /** The language on screen. */
  const [locale, setLocale] = useState<string>(HELP_ORIGINAL_LOCALE);
  const [history, setHistory] = useState<{ locale: string; view: HistoryView } | null>(null);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  /** Counts restores of a translation, so its editor starts over. */
  const [restores, setRestores] = useState(0);
  const translationFlush = useRef<() => Promise<unknown>>(() => Promise.resolve());

  const flushArticle = article.flush;
  const flushAll = useCallback(
    () => Promise.all([flushArticle(), translationFlush.current()]),
    [flushArticle],
  );

  /** Changes the row, so the table and this page agree before it is fetched again. */
  const patchRow = (change: (row: HelpAdminArticle) => Partial<HelpAdminArticle>) => {
    queryClient.setQueryData<HelpAdminTree>(helpTreeKey(workspaceSlug), (tree) =>
      tree && {
        ...tree,
        articles: tree.articles.map((row) => (row.id === id ? { ...row, ...change(row) } : row)),
      },
    );
  };
  const languages: HelpArticleLanguage[] = item?.languages ?? [];
  const keepLanguage = ({ locale: code, status: state, outdated, slug: own }: HelpTranslationRecord) => {
    const next = { locale: code, status: state, outdated, slug: own ?? null };
    patchRow((row) => ({
      languages: row.languages.some((l) => l.locale === code)
        ? row.languages.map((l) => (l.locale === code ? next : l))
        : [...row.languages, next],
    }));
  };
  const outdateLanguages = () => patchRow((row) => ({ languages: row.languages.map((l) => ({ ...l, outdated: true })) }));

  const openLanguage = (next: string) => {
    void flushAll();
    setLocale(next);
  };

  /** Adds the languages one after another, then shows the first. */
  const createLanguages = async (list: string[], from: TranslateFrom) => {
    if (!id || list.length === 0) return;
    const names = list.map((code) => helpLocale(code).english);
    const waiting =
      from === "ai"
        ? toast.loading(`Translating into ${names.length > 2 ? `${names.length} languages` : names.join(" and ")}…`)
        : undefined;
    let first: string | null = null;
    try {
      // The translation is made from what has been saved.
      await flushAll();
      for (const [index, next] of list.entries()) {
        try {
          const res = await client.help.translationCreate.$post({
            slug: workspaceSlug,
            articleId: id,
            locale: next as never,
            from,
          });
          const { translation } = (await res.json()) as { translation: HelpTranslationRecord };
          keepLanguage(translation);
          first ??= next;
        } catch (error) {
          toast.error(error instanceof Error && error.message ? error.message : `Couldn't add ${names[index]}`);
        }
      }
      if (first) {
        setHistory(null);
        setLocale(first);
      }
      void refresh();
    } finally {
      if (waiting !== undefined) toast.dismiss(waiting);
    }
  };
  const createLanguage = (next: string, from: TranslateFrom) => createLanguages([next], from);

  // Who is credited. Before there is a row, it is whoever is writing.
  const authorId = item?.authorId ?? record?.authorId ?? session?.user?.id ?? "";
  const people: HelpPerson[] = (members ?? [])
    .filter((member) => member.userId)
    .map((member) => ({
      id: member.userId,
      name: member.name || member.email?.split("@")[0] || null,
      image: member.image ?? null,
    }));
  const authors: HelpPerson[] = item?.authors ?? [
    people.find((person) => person.id === authorId) ?? {
      id: authorId,
      name: session?.user?.name ?? null,
      image: session?.user?.image ?? null,
    },
  ];
  // One save at a time, so quick picks arrive in the order they were made.
  const authorsChain = useRef<Promise<unknown>>(Promise.resolve());
  const setAuthors = (next: HelpPerson[]) => {
    if (!id) return;
    patchRow(() => ({ authors: next }));
    authorsChain.current = authorsChain.current.then(async () => {
      try {
        await client.help.authorsSet.$post({ slug: workspaceSlug, articleId: id, userIds: next.map((p) => p.id) });
      } catch (error) {
        toast.error(error instanceof Error && error.message ? error.message : "Couldn't change the authors");
      }
      await refresh();
    });
  };

  /** Shows that part of the history, or closes the panel when it is what's showing. */
  const toggleHistory = async (view: HistoryView = { kind: "list" }, historyLocale = locale) => {
    if (history?.locale === historyLocale && sameHistoryView(history.view, view)) return setHistory(null);
    await flushAll();
    setHistory({ locale: historyLocale, view });
  };

  const restored = (result: RestoreResult) => {
    if (!id) return;
    if (result.article) {
      article.replace(result.article);
      outdateLanguages();
    }
    if (result.translation) {
      keepLanguage(result.translation as HelpTranslationRecord);
      setRestores((current) => current + 1);
    }
    void refresh();
  };

  const remove = async () => {
    if (!id) return;
    try {
      const res = await client.help.articlesDelete.$post({ slug: workspaceSlug, articleIds: [id] });
      await expectOk(res, "Couldn't delete the article");
      article.discard();
      toast.success("Article deleted");
      setHistory(null);
      onDeleted();
      void refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't delete the article");
    }
  };

  const compact = size === "peek";
  const firstButtons = leading(flushAll);
  const publicUrl = article.slug ? articleUrl(workspaceSlug, article.slug) : undefined;

  /* History and the other languages need a saved article. */
  const controls = id ? (
    <>
      <LanguageMenu languages={languages} locale={locale} onOpen={openLanguage} onCreate={createLanguage} align="end" tip="Language">
        <button
          type="button"
          aria-label={`Language: ${helpLocale(locale).english}`}
          className={barTextButton}
        >
          <LanguageFlag locale={locale} />
          <span className="hidden @max-[380px]/bar:hidden sm:inline">{helpLocale(locale).name}</span>
          <CaretDownIcon className="size-3" />
        </button>
      </LanguageMenu>
      {compact ? null : (
        <ActionTooltip label="Version history">
          <button
            type="button"
            aria-label="Version history"
            aria-expanded={history !== null}
            onClick={() => (history ? setHistory(null) : void toggleHistory())}
            className={barTextButton}
          >
            <Clock className={cn("size-4", notion.icon)} />
            <span className="hidden md:inline @max-[460px]/bar:hidden">History</span>
          </button>
        </ActionTooltip>
      )}
    </>
  ) : null;

  const historyPanel = (
    <PeekDoor>
    {history && id ? (
      <HistoryPanel
        key={history.locale}
        workspaceSlug={workspaceSlug}
        articleId={id}
        articleTitle={article.title}
        locale={history.locale}
        languages={languages}
        published={
          status === "published" &&
          (history.locale === HELP_ORIGINAL_LOCALE ||
            languages.some((l) => l.locale === history.locale && l.status === "published"))
        }
        view={history.view}
        // Ignored once the panel is closed, so a restore finishing late can't reopen it.
        onViewChange={(view) => setHistory((current) => current && { ...current, view })}
        className={peekBodyClass}
        flush={flushAll}
        onLocaleChange={(next) => setHistory({ locale: next, view: { kind: "list" } })}
        onCreateLanguage={createLanguage}
        onRestored={restored}
        onClose={() => setHistory(null)}
      />
    ) : null}
    </PeekDoor>
  );

  const analyticsPanel = id ? (
    <ArticleAnalyticsDoor
      open={analyticsOpen}
      workspaceSlug={workspaceSlug}
      articleId={id}
      title={article.title}
      onClose={() => setAnalyticsOpen(false)}
      // The version history only opens on the full page.
      onSeeVersion={
        compact
          ? undefined
          : (versionId) => {
              setAnalyticsOpen(false);
              void toggleHistory({ kind: "version", id: versionId }, HELP_ORIGINAL_LOCALE);
            }
      }
      onOpenLanguage={(next) => {
        setAnalyticsOpen(false);
        openLanguage(next);
      }}
      articleHref={publicUrl}
      languages={languages}
      onCreateLanguages={(list, from) => {
        setAnalyticsOpen(false);
        void createLanguages(list, from);
      }}
    />
  ) : null;

  if (id && locale !== HELP_ORIGINAL_LOCALE) {
    const published = status === "published" && languages.some((l) => l.locale === locale && l.status === "published");
    return (
      <>
        <TranslationEditor
          key={`${locale}:${restores}`}
          workspaceSlug={workspaceSlug}
          articleId={id}
          locale={locale}
          size={size}
          original={{
            title: article.title,
            summary: article.summary,
            content: article.getContent(),
            updatedAt: article.updatedAt,
          }}
          url={
            published && article.slug
              ? `${articleUrl(workspaceSlug, languages.find((l) => l.locale === locale)?.slug ?? article.slug)}/${locale}`
              : undefined
          }
          leading={firstButtons}
          controls={controls}
          mentions={mentions}
          upload={upload}
          prose={articleProse}
          flushRef={translationFlush}
          onChanged={(translation) => {
            keepLanguage(translation);
            void refresh();
          }}
          onDeleted={() => {
            patchRow((row) => ({ languages: row.languages.filter((l) => l.locale !== locale) }));
            setHistory(null);
            setLocale(HELP_ORIGINAL_LOCALE);
            void refresh();
          }}
          onSeeChanges={
            compact ? undefined : (date) => void toggleHistory({ kind: "since", date }, HELP_ORIGINAL_LOCALE)
          }
        >
          {children}
        </TranslationEditor>
        {historyPanel}
        {analyticsPanel}
      </>
    );
  }

  const bar = (
    <ArticleBar
      compact={compact}
      leading={firstButtons}
      controls={controls}
      notice={capTag}
      status={status}
      save={article.save}
      updatedAt={article.updatedAt}
      url={publicUrl}
      onStatusChange={article.setStatus}
      onPublishLocked={publishLocked ? () => setPlansOpen(true) : undefined}
      onDelete={id ? remove : undefined}
      action={
        // The text as it stands in the editor; the AI chats read the published page's Markdown.
        <CopyPageButton
          variant="bar"
          getMarkdown={async () =>
            helpArticleMarkdown({
              title: article.title || "Untitled",
              summary: article.summary,
              content: editorRef.current?.getContent() ?? article.getContent(),
              updatedAt: article.updatedAt,
              url: status === "published" ? publicUrl : undefined,
            })
          }
          viewHref={status === "published" && publicUrl ? `${publicUrl}.md` : undefined}
          aiUrl={status === "published" && publicUrl ? `${publicUrl}.md` : undefined}
        />
      }
    />
  );

  const page = (
    <ArticleDocument
      workspaceSlug={workspaceSlug}
      title={article.title}
      summary={article.summary}
      status={status}
      publishedCount={workspace?.plan === "free" && tree ? published : undefined}
      collectionId={collectionId}
      collections={collections}
      slug={article.slug}
      articleId={id ?? undefined}
      createdAt={record?.createdAt ?? (id ? article.updatedAt : undefined)}
      authors={
        <AuthorsValue
          authors={authors}
          members={people}
          userId={session?.user?.id}
          onChange={id && item ? setAuthors : undefined}
        />
      }
      languages={
        id && item ? <LanguagesValue languages={languages} onOpen={openLanguage} onCreate={createLanguage} /> : null
      }
      address={
        id && item && article.slug ? (
          <ArticleAddresses
            workspaceSlug={workspaceSlug}
            articleId={id}
            slug={article.slug}
            published={status === "published"}
            languages={languages}
            onSaved={(code, saved) => {
              if (code === HELP_ORIGINAL_LOCALE) article.keepSlug(saved!);
              else patchRow((row) => ({ languages: row.languages.map((l) => (l.locale === code ? { ...l, slug: saved } : l)) }));
            }}
          />
        ) : undefined
      }
      stats={{
        viewCount: item?.viewCount ?? 0,
        helpfulCount: item?.helpfulCount ?? 0,
        notHelpfulCount: item?.notHelpfulCount ?? 0,
      }}
      onTitleChange={article.setTitle}
      onTitleDone={() => void article.flush()}
      onTitleEnter={() => editorRef.current?.focus()}
      onSummaryChange={article.setSummary}
      onStatusChange={article.setStatus}
      onCollectionChange={article.setCollectionId}
      onOpenAnalytics={id ? () => setAnalyticsOpen(true) : undefined}
      autoFocusTitle={!record && !article.revision}
      after={after?.({
        collectionId,
        flush: flushAll,
        history:
          id ? (
            <HistorySection
              openId={history?.locale === HELP_ORIGINAL_LOCALE && history.view.kind === "version" ? history.view.id : undefined}
              workspaceSlug={workspaceSlug}
              articleId={id}
              published={status === "published"}
              onOpen={(versionId) => void toggleHistory({ kind: "version", id: versionId }, HELP_ORIGINAL_LOCALE)}
              onSeeAll={() => void toggleHistory({ kind: "list" }, HELP_ORIGINAL_LOCALE)}
            />
          ) : null,
      })}
    >
      <div
        className={articleProse}
        onFocus={() => setFocused(true)}
        onBlur={(event) => {
          if (event.currentTarget.contains(event.relatedTarget as Node)) return;
          setFocused(false);
          void article.flush();
        }}
      >
        <FeedEditor
          key={article.revision}
          ref={editorRef}
          initialContent={article.getContent()}
          placeholder="Press / for commands"
          mentionSuggestions={mentions}
          onImageUpload={upload}
          onUpdate={article.setContent}
        />
      </div>
      <div className="pt-2.5">
        <EditFooter
          status={article.save}
          problem={id && !article.title.trim() ? "Articles need a title" : null}
          editing={focused}
          editingTitle={false}
          onRetry={() => void article.flush()}
        />
      </div>
    </ArticleDocument>
  );

  return (
    <>
      {children({ bar, page })}
      {historyPanel}
      {analyticsPanel}
      {publishLocked ? (
        <Pricing slug={workspaceSlug} collapsed={false} plan="free" open={plansOpen} onOpenChange={setPlansOpen} />
      ) : null}
    </>
  );
}
