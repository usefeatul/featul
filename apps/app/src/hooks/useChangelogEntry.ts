"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { client } from "@featul/api/client";
import { toast } from "sonner";
import type { JSONContent } from "@featul/editor";
import type { FeedEditorRef } from "@/components/editor/editor";
import { IMAGE_UPLOAD_CONTENT_TYPES, CHANGELOG_IMAGE_UPLOAD_MAX_BYTES } from "@featul/api/upload/policy";
import { uploadFileToSignedUrl } from "@/lib/upload";

interface UseChangelogEntryProps {
    workspaceSlug: string;
    mode: "create" | "edit";
    entryId?: string;
    autoSaveSuspended?: boolean;
    initialAuthorIds?: string[];
    initialData?: {
        title: string;
        content: JSONContent;
        summary?: string | null;
        coverImage?: string | null;
        tags: string[];
        relatedPostIds?: string[];
        status: "draft" | "published";
        scheduledAt?: Date | null;
    };
    /** Saving plain edits says nothing; the page shows "Saved" itself. */
    quiet?: boolean;
    /** Save what is unsaved when the editor goes away, as a side peek does. */
    saveOnLeave?: boolean;
    onSaved?: (snapshot: ChangelogEntrySnapshot) => void;
}

/** What was just written to the server, for lists showing the same entry. */
export type ChangelogEntrySnapshot = {
    title: string;
    content: JSONContent;
    coverImage: string | null;
    tags: string[];
    relatedPostIds: string[];
    authorIds: string[];
    isDraft: boolean;
    scheduledAt: Date | null;
};

/** Writes to one entry run one after another, so an older one never lands last. */
const pendingSaves = new Map<string, Promise<unknown>>();

function queueSave<T>(entryId: string, save: () => Promise<T>): Promise<T> {
    const next = (pendingSaves.get(entryId) ?? Promise.resolve()).catch(() => undefined).then(save);
    pendingSaves.set(entryId, next);
    const done = () => {
        if (pendingSaves.get(entryId) === next) pendingSaves.delete(entryId);
    };
    next.then(done, done);
    return next;
}

/** Resolves once nothing is being written to the entry, so a fetch after it reads the latest. */
export async function waitForPendingSave(entryId: string) {
    await pendingSaves.get(entryId)?.catch(() => undefined);
}

/** Changelog editor form, signed image upload, save, and 5s dirty autosave unless suspended. */
export function useChangelogEntry({
    workspaceSlug,
    mode,
    entryId,
    autoSaveSuspended = false,
    initialAuthorIds = [],
    initialData,
    quiet = false,
    saveOnLeave = false,
    onSaved,
}: UseChangelogEntryProps) {
    const router = useRouter();
    const editorRef = useRef<FeedEditorRef>(null);

    const [title, setTitle] = useState(initialData?.title || "");
    const [summary, setSummary] = useState(initialData?.summary || "");
    const [coverImage, setCoverImage] = useState<string | null>(initialData?.coverImage || null);
    const [selectedTags, setSelectedTags] = useState<string[]>(initialData?.tags || []);
    const [relatedPostIds, setRelatedPostIds] = useState<string[]>(initialData?.relatedPostIds || []);
    const [authorIds, setAuthorIds] = useState<string[]>(initialAuthorIds);
    const [isDraft, setIsDraftState] = useState(initialData?.status !== "published");
    const [scheduledAt, setScheduledAtState] = useState<Date | null>(initialData?.scheduledAt ?? null);
    // Only send publish state when the user touched it, so an open editor's
    // autosave can't revert an entry the scheduler published in the meantime.
    const publishStateChanged = useRef(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isDirty, setDirtyState] = useState(false);
    // Counts edits, so one made while a save is in flight isn't marked as saved.
    const editVersion = useRef(0);
    const dirtyRef = useRef(false);
    const contentRef = useRef<JSONContent | undefined>(initialData?.content);
    const discarded = useRef(false);
    const setIsDirty = useCallback((next: boolean) => {
        if (next) {
            editVersion.current += 1;
            // Some edits, such as the assistant's, set the text without reporting it.
            contentRef.current = editorRef.current?.getContent() ?? contentRef.current;
        }
        dirtyRef.current = next;
        setDirtyState(next);
    }, []);

    const setIsDraft = useCallback((next: boolean) => {
        publishStateChanged.current = true;
        setIsDraftState(next);
        if (!next) setScheduledAtState(null);
    }, []);

    /** Scheduling keeps the entry a draft until the time passes. */
    const setScheduledAt = useCallback((next: Date | null) => {
        publishStateChanged.current = true;
        setScheduledAtState(next);
        if (next) setIsDraftState(true);
    }, []);

    // Image upload handler
    const handleImageUpload = useCallback(async (file: File): Promise<string> => {
        if (!IMAGE_UPLOAD_CONTENT_TYPES.includes(file.type as (typeof IMAGE_UPLOAD_CONTENT_TYPES)[number])) {
            throw new Error("Unsupported file type");
        }
        if (file.size > CHANGELOG_IMAGE_UPLOAD_MAX_BYTES) {
            throw new Error("Image too large. Maximum size is 5MB.");
        }

        const res = await client.storage.getUploadUrl.$post({
            slug: workspaceSlug,
            fileName: file.name,
            contentType: file.type,
            fileSize: file.size,
            folder: "changelog/content",
        });
        const data = await res.json();

        if ("uploadUrl" in data && "publicUrl" in data) {
            await uploadFileToSignedUrl(data.uploadUrl, file);
            return data.publicUrl;
        }
        throw new Error("Failed to upload image");
    }, [workspaceSlug]);

    const onSavedRef = useRef(onSaved);
    onSavedRef.current = onSaved;

    const handleSave = useCallback(async () => {
        if (discarded.current) return;
        const content = editorRef.current?.getContent();

        if (!title.trim()) {
            toast.error("Please enter a title");
            return;
        }

        if (!content || !content.content?.length) {
            toast.error("Please add some content");
            return;
        }

        setIsSaving(true);
        const sentVersion = editVersion.current;
        const unchangedSince = () => editVersion.current === sentVersion;
        try {
            if (mode === "create") {
                const res = await client.changelog.entriesCreate.$post({
                    slug: workspaceSlug,
                    title: title.trim(),
                    content: content as { type: string; content?: unknown[] },
                    summary: summary.trim() ? summary.trim() : undefined,
                    coverImage: coverImage || undefined,
                    tags: selectedTags,
                    relatedPostIds,
                    authorIds: authorIds.length > 0 ? authorIds : undefined,
                    status: isDraft ? "draft" : "published",
                    scheduledAt: isDraft && scheduledAt ? scheduledAt : undefined,
                });
                const data = await res.json();
                if ("ok" in data && data.ok) {
                    toast.success(scheduledAt ? "Entry scheduled" : isDraft ? "Draft saved" : "Entry published");
                    publishStateChanged.current = false;
                    setIsDirty(false);
                    discarded.current = true;
                    router.replace(`/workspaces/${workspaceSlug}/changelog/${data.entry.id}/edit`);
                } else {
                    toast.error("Failed to create entry");
                }
            } else if (entryId) {
                const res = await queueSave(entryId, () => client.changelog.entriesUpdate.$post({
                    slug: workspaceSlug,
                    entryId,
                    title: title.trim(),
                    content: content as { type: string; content?: unknown[] },
                    summary: summary.trim() ? summary.trim() : null,
                    coverImage: coverImage,
                    tags: selectedTags,
                    relatedPostIds,
                    authorIds: authorIds.length > 0 ? authorIds : undefined,
                    ...(publishStateChanged.current
                        ? {
                            status: isDraft ? "draft" : "published",
                            scheduledAt: isDraft ? scheduledAt : null,
                        }
                        : {}),
                }));
                const data = await res.json();
                if ("ok" in data && data.ok) {
                    if (publishStateChanged.current) {
                        toast.success(!isDraft ? "Entry published" : scheduledAt ? "Entry scheduled" : "Moved to drafts");
                    } else if (!quiet) {
                        toast.success("Changes saved");
                    }
                    if (unchangedSince()) {
                        publishStateChanged.current = false;
                        setIsDirty(false);
                    }
                    onSavedRef.current?.({
                        title: title.trim(),
                        content,
                        coverImage,
                        tags: selectedTags,
                        relatedPostIds,
                        authorIds,
                        isDraft,
                        scheduledAt: isDraft ? scheduledAt : null,
                    });
                } else {
                    toast.error("Failed to update entry");
                }
            }
        } catch (err) {
            toast.error("Something went wrong");
            console.error(err);
        } finally {
            setIsSaving(false);
        }
    }, [mode, workspaceSlug, entryId, title, summary, coverImage, selectedTags, relatedPostIds, authorIds, isDraft, scheduledAt, router, quiet, setIsDirty]);

    // Publish-state changes from the publish panel save right away rather than waiting for autosave.
    const [saveRequested, setSaveRequested] = useState(false);
    useEffect(() => {
        if (!saveRequested || isSaving) return;
        setSaveRequested(false);
        void handleSave();
    }, [saveRequested, isSaving, handleSave]);

    const requestSave = useCallback(() => {
        setIsDirty(true);
        setSaveRequested(true);
    }, [setIsDirty]);

    /** Saves anything unsaved now and waits for it, before leaving for another view of the entry. */
    const flush = useCallback(async () => {
        if (dirtyRef.current) await handleSave();
        if (entryId) await waitForPendingSave(entryId);
    }, [handleSave, entryId]);

    /** The entry is gone: nothing more should be written to it. */
    const discard = useCallback(() => {
        discarded.current = true;
        setIsDirty(false);
    }, [setIsDirty]);

    /** Follows a publish made somewhere else, such as a row's menu, without sending it back. */
    const syncPublishState = useCallback((nextDraft: boolean, nextScheduledAt: Date | null) => {
        if (publishStateChanged.current) return;
        setIsDraftState(nextDraft);
        setScheduledAtState(nextScheduledAt);
    }, []);

    // Leaving with unsaved edits sends them once more from the latest values; the editor is already gone.
    const leaving = useRef<() => void>(() => undefined);
    leaving.current = () => {
        const content = contentRef.current;
        // A half-written answer from the assistant is not worth keeping.
        if (!saveOnLeave || autoSaveSuspended || !dirtyRef.current || discarded.current || !entryId) return;
        if (!title.trim() || !content?.content?.length) return;
        dirtyRef.current = false;
        const snapshot: ChangelogEntrySnapshot = {
            title: title.trim(),
            content,
            coverImage,
            tags: selectedTags,
            relatedPostIds,
            authorIds,
            isDraft,
            scheduledAt: isDraft ? scheduledAt : null,
        };
        void queueSave(entryId, () => client.changelog.entriesUpdate.$post({
            slug: workspaceSlug,
            entryId,
            title: snapshot.title,
            content: content as { type: string; content?: unknown[] },
            summary: summary.trim() ? summary.trim() : null,
            coverImage: coverImage,
            tags: selectedTags,
            relatedPostIds,
            authorIds: authorIds.length > 0 ? authorIds : undefined,
            ...(publishStateChanged.current
                ? { status: isDraft ? "draft" : "published", scheduledAt: snapshot.scheduledAt }
                : {}),
        })).then(
            (res) => {
                if (res.ok) onSavedRef.current?.(snapshot);
                else toast.error(`Couldn't save "${snapshot.title}"`);
            },
            () => toast.error(`Couldn't save "${snapshot.title}"`),
        );
    };
    useEffect(() => () => leaving.current(), []);

    // Auto-save effect
    useEffect(() => {
        if (isDirty && !isSaving && !autoSaveSuspended) {
            const timer = setTimeout(() => {
                handleSave();
            }, 5000); // Auto-save after 5 seconds
            return () => clearTimeout(timer);
        }
    }, [isDirty, isSaving, autoSaveSuspended, handleSave]);

    return {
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
    };
}
