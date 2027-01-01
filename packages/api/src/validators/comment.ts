import { z } from "zod"
import { fingerprintSchema } from "./shared"

const attachmentSchema = z.object({
  name: z.string().max(255),
  url: z.string().url().max(2048),
  type: z.string().max(128),
})

// Mentions are parsed server-side from the content; client values are dropped.
// "markdown" marks comments written in the team's rich text editor; plain text is the default.
const commentFormatSchema = z.enum(["markdown"])

const metadataSchema = z.object({
  attachments: z.array(attachmentSchema).max(5).optional(),
  format: commentFormatSchema.optional(),
})

const commentSurfaceSchema = z.enum(["workspace", "public"])

export const createCommentInputSchema = z.object({
  postId: z.string().min(1),
  content: z.string().max(5000).default(""),
  parentId: z.string().min(1).optional(),
  isInternal: z.boolean().optional(),
  metadata: metadataSchema.optional(),
  fingerprint: fingerprintSchema,
}).refine(
  (data) => {
    const hasContent = data.content.trim().length > 0
    const hasAttachments = data.metadata?.attachments && data.metadata.attachments.length > 0
    return hasContent || hasAttachments
  },
  {
    message: "Comment must have content or an image",
  }
)

// 16 kHz mono 16-bit WAV, base64: ~2.56M chars for the 60s client cap.
export const transcribeCommentAudioInputSchema = z.object({
  postId: z.string().min(1),
  audio: z.string().min(1).max(2_700_000),
  format: z.literal("wav"),
})

export const updateCommentInputSchema = z.object({
  commentId: z.string().min(1),
  content: z.string().min(1).max(5000),
  format: z.enum(["markdown", "plain"]).optional(),
})

export const deleteCommentInputSchema = z.object({
  commentId: z.string().min(1),
})

export const listCommentsInputSchema = z.object({
  postId: z.string().min(1),
  fingerprint: fingerprintSchema,
  surface: commentSurfaceSchema.optional().default("workspace"),
})

export const voteCommentInputSchema = z.object({
  commentId: z.string().min(1),
  voteType: z.enum(["upvote", "downvote"]),
  fingerprint: fingerprintSchema,
})

export const reactCommentInputSchema = z.object({
  commentId: z.string().min(1),
  emoji: z.literal("👍"),
  active: z.boolean(),
})

export const reportCommentInputSchema = z.object({
  commentId: z.string().min(1),
  reason: z.enum(["spam", "harassment", "inappropriate", "off_topic", "other"]),
  description: z.string().max(1000).optional(),
})

export const pinCommentInputSchema = z.object({
  commentId: z.string().min(1),
  isPinned: z.boolean(),
})

export const setCommentVisibilityInputSchema = z.object({
  commentId: z.string().min(1),
  isInternal: z.boolean(),
})

export const mentionsListInputSchema = z.object({
  limit: z.coerce.number().min(1).max(100).optional(),
  /** The inbox, or what was archived from it. */
  view: z.enum(["inbox", "archived"]).optional(),
  /** Only this workspace's notifications; each workspace has its own inbox. */
  workspaceSlug: z.string().min(1).optional(),
})

export const mentionsWorkspaceInputSchema = z.object({
  workspaceSlug: z.string().min(1).optional(),
})

export const mentionsArchiveInputSchema = z.object({
  id: z.string().min(1),
  archived: z.boolean(),
})

export const mentionsMarkReadInputSchema = z.object({
  id: z.string().min(1),
})

export type CreateCommentInput = z.infer<typeof createCommentInputSchema>
export type UpdateCommentInput = z.infer<typeof updateCommentInputSchema>
export type DeleteCommentInput = z.infer<typeof deleteCommentInputSchema>
export type ListCommentsInput = z.infer<typeof listCommentsInputSchema>
export type VoteCommentInput = z.infer<typeof voteCommentInputSchema>
export type ReportCommentInput = z.infer<typeof reportCommentInputSchema>
export type PinCommentInput = z.infer<typeof pinCommentInputSchema>
export type SetCommentVisibilityInput = z.infer<typeof setCommentVisibilityInputSchema>
export type MentionsListInput = z.infer<typeof mentionsListInputSchema>
export type MentionsMarkReadInput = z.infer<typeof mentionsMarkReadInputSchema>
export type CommentSurface = z.infer<typeof commentSurfaceSchema>
