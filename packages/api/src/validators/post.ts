import { z } from "zod"
import { fingerprintSchema } from "./shared"
import {
  POST_CONTENT_MIN_LENGTH,
  POST_TITLE_MAX_LENGTH,
  POST_TITLE_MIN_LENGTH,
} from "./postValidation"
import { POST_MAX_IMAGES } from "../upload/policy"

const postTitleSchema = z
  .string()
  .trim()
  .min(POST_TITLE_MIN_LENGTH, `Title must be at least ${POST_TITLE_MIN_LENGTH} characters`)
  .max(POST_TITLE_MAX_LENGTH, `Title must be at most ${POST_TITLE_MAX_LENGTH} characters`)

const postContentSchema = z
  .string()
  .trim()
  .min(POST_CONTENT_MIN_LENGTH)
  .max(50000)

const postImagesSchema = z
  .array(
    z.object({
      url: z.string().url(),
      name: z.string().max(255).optional(),
      type: z.string().max(128).optional(),
    })
  )
  .max(POST_MAX_IMAGES)
  .optional()

export const byIdSchema = z.object({ postId: z.string().min(1) })

export const setMemberVoteSchema = byIdSchema.extend({
  userId: z.string().min(1),
  voted: z.boolean(),
})

export const postActivitySchema = byIdSchema.extend({
  surface: z.enum(["workspace", "public"]).default("public"),
  offset: z.coerce.number().int().min(0).max(100000).default(0),
})

export const updatePostMetaSchema = z.object({
  postId: z.string().min(1),
  /** Planned dates on the roadmap timeline, each a calendar day. Null clears them. */
  timeline: z
    .object({
      start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
      end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
    })
    .refine((t) => !t.start || !t.end || t.start <= t.end, { message: "The end comes before the start" })
    .nullable()
    .optional(),
  roadmapStatus: z.string().min(1).max(64).optional(),
  isPinned: z.boolean().optional(),
  isLocked: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isPrivate: z.boolean().optional(),
  snoozedUntil: z
    .union([z.string().datetime(), z.coerce.date()])
    .nullable()
    .optional()
    .transform((value) => {
      if (value === undefined) return undefined
      if (value === null) return null
      return value instanceof Date ? value : new Date(value)
    }),
})

export const updatePostBoardSchema = z.object({
  postId: z.string().min(1),
  boardSlug: z.string().min(1).max(128),
})

export const votePostSchema = z.object({
  postId: z.string().min(1),
  fingerprint: fingerprintSchema,
})

export const createPostSchema = z.object({
  title: postTitleSchema,
  content: postContentSchema,
  image: z.string().url().optional(),
  images: postImagesSchema,
  workspaceSlug: z.string().min(1),
  boardSlug: z.string().min(1),
  fingerprint: fingerprintSchema.optional(),
  roadmapStatus: z.string().min(1).max(64).optional(),
  tags: z.array(z.string().min(1)).optional(),
  /** Workspace member to post as; team only. Defaults to the signed-in user. */
  authorId: z.string().min(1).optional(),
  /** Keeps the post off the public portal; team only. */
  isPrivate: z.boolean().optional(),
})

export const updatePostSchema = z.object({
  postId: z.string().min(1),
  title: postTitleSchema.optional(),
  content: postContentSchema.optional(),
  image: z.string().url().optional().nullable(),
  images: postImagesSchema,
  boardSlug: z.string().min(1).optional(),
  roadmapStatus: z.string().min(1).max(64).optional(),
  tags: z.array(z.string().min(1)).optional(),
  /** "markdown" when the description was written in the rich editor. */
  format: z.enum(["markdown", "plain"]).optional(),
})

export const reportPostSchema = z.object({
  postId: z.string().min(1),
  reason: z.enum(["spam", "harassment", "inappropriate", "off_topic", "other"]),
  description: z.string().max(500).optional(),
})

export const transcribePostAudioSchema = z.object({
  workspaceSlug: z.string().min(1),
  audio: z.string().min(1).max(2_700_000),
  format: z.literal("wav"),
})

export const getSimilarSchema = z.object({
  title: z.string().min(1),
  boardSlug: z.string().min(1),
  workspaceSlug: z.string().min(1),
  /** "workspace" lets team members be warned about team-only duplicates too. */
  surface: z.enum(["workspace", "public"]).default("public"),
})

export const mergePostSchema = z.object({
  postId: z.string().min(1),
  targetPostId: z.string().min(1),
  mergeType: z.enum(["merge_into", "merge_here"]),
  reason: z.string().max(500).optional(),
  /** Email the closed request's voters that it now lives in the target. */
  notifyVoters: z.boolean().optional(),
})

/** `postId` is the closed request: a request is merged into one other at most. */
export const unmergeSchema = z.object({
  postId: z.string().min(1),
  /** Email the people whose votes go back that the request is open again. */
  notifyVoters: z.boolean().optional(),
})

export const unmergePreviewSchema = z.object({
  postId: z.string().min(1),
})

export const mergePreviewSchema = z.object({
  postId: z.string().min(1),
  otherPostId: z.string().min(1),
})

export const mergeHerePostSchema = z.object({
  postId: z.string().min(1),
  sourcePostIds: z.array(z.string().min(1)).min(1),
  reason: z.string().max(500).optional(),
})

export const searchMergeCandidatesSchema = z.object({
  postId: z.string().min(1),
  query: z.string().max(128).optional(),
  excludeSelf: z.boolean().optional().default(true),
})
