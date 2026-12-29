"use client"

import React, { useTransition } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { client } from "@featul/api/client"
import {
  EditorContent,
  EditorContext,
  parseCommentMarkdown,
  useCommentEditor,
  type JSONContent,
} from "@featul/editor"
import { CommentBubbleMenu, richCommentEditorClass, useMentionSuggestions } from "./RichCommentForm"
import { formatCommands, mentionCommand, useCommentSlash } from "./slash"

const editCommands = [...formatCommands, mentionCommand]

/** Plain comments open as one paragraph per line, so nothing reads as markdown by accident. */
function plainToDoc(text: string): JSONContent {
  return {
    type: "doc",
    content: text.split("\n").map((line) => ({
      type: "paragraph",
      content: line ? [{ type: "text", text: line }] : [],
    })),
  }
}

/** Edit a comment in the rich text editor. Saving stores it as markdown. */
export default function RichCommentEdit({
  commentId,
  content,
  isMarkdown,
  workspaceSlug,
  onDone,
  onSaved,
}: {
  commentId: string
  content: string
  isMarkdown: boolean
  workspaceSlug?: string
  onDone: () => void
  onSaved?: () => void
}) {
  const [isPending, startTransition] = useTransition()
  const queryClient = useQueryClient()
  const mentionSuggestions = useMentionSuggestions(workspaceSlug)
  const slash = useCommentSlash(editCommands)

  const save = () => {
    if (!editor || isPending) return
    const next = editor.isEmpty ? "" : editor.getMarkdown().trim()
    if (!next) {
      onDone()
      return
    }
    if (isMarkdown && next === content.trim()) {
      onDone()
      return
    }
    startTransition(async () => {
      try {
        const res = await client.comment.update.$post({ commentId, content: next, format: "markdown" })
        if (!res.ok) {
          toast.error("Failed to update comment")
          return
        }
        toast.success("Comment updated")
        onDone()
        onSaved?.()
        queryClient.invalidateQueries({ queryKey: ["member-activity"] })
      } catch {
        toast.error("Failed to update comment")
      }
    })
  }

  const editor = useCommentEditor({
    content: isMarkdown ? parseCommentMarkdown(content) : plainToDoc(content),
    mentionSuggestions,
    autofocus: "end",
    editorProps: { attributes: { class: richCommentEditorClass, "aria-label": "Edit comment" } },
    onSubmit: save,
    onCancel: onDone,
    slash: slash.bridge,
  })
  React.useEffect(() => {
    slash.editorRef.current = editor
  }, [editor, slash.editorRef])

  React.useEffect(() => {
    editor?.setEditable(!isPending)
  }, [editor, isPending])

  return (
    <div className="mt-0.5 flex flex-col gap-1">
      <EditorContext.Provider value={{ editor }}>
        <EditorContent editor={editor} />
        {editor ? <CommentBubbleMenu /> : null}
      </EditorContext.Provider>
      {slash.menu}
      <div className="flex items-center gap-3 text-xs leading-4">
        <button
          type="button"
          onClick={save}
          disabled={isPending}
          className="cursor-pointer font-medium text-[#2383E2] hover:text-[#0077D4] disabled:opacity-60"
        >
          {isPending ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="cursor-pointer text-[#787774] hover:text-[#37352F] dark:text-[#9B9B9B] dark:hover:text-[#D4D4D4]"
        >
          Cancel
        </button>
        <span className="text-[#9B9A97] dark:text-[#7F7F7F]">Enter to save · Esc to cancel · / for commands</span>
      </div>
    </div>
  )
}
