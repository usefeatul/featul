import { z } from "zod";

export const bySlugSchema = z.object({ slug: z.string().min(2).max(64) });

/** Serialized Tiptap JSON cap for changelog and help documents. */
export const ENTRY_CONTENT_MAX_BYTES = 500_000;
/** Deepest node nesting accepted (doc > list > item > ... ). */
export const ENTRY_CONTENT_MAX_DEPTH = 64;

const IMAGE_NODE_TYPES = new Set(["image", "figure"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isLocalHostname(hostname: string) {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname.endsWith(".localhost")
  );
}

/** Image nodes may only point at HTTPS (or local dev HTTP) sources. */
export function isSafeContentImageSrc(value: unknown): boolean {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const url = new URL(value.trim());
    return (
      url.protocol === "https:" ||
      (url.protocol === "http:" && isLocalHostname(url.hostname))
    );
  } catch {
    return false;
  }
}

/** Depth of nested `content` arrays, walked iteratively; stops past `limit`. */
function contentDepthExceeds(root: unknown, limit: number): boolean {
  const stack: Array<{ node: unknown; depth: number }> = [
    { node: root, depth: 1 },
  ];
  while (stack.length) {
    const { node, depth } = stack.pop()!;
    if (depth > limit) return true;
    if (!isRecord(node) || !Array.isArray(node.content)) continue;
    for (const child of node.content) stack.push({ node: child, depth: depth + 1 });
  }
  return false;
}

/** Drop image/figure nodes whose src is not an HTTPS URL (e.g. data: URIs). */
function stripUnsafeImages<T>(node: T): T {
  if (!isRecord(node) || !Array.isArray(node.content)) return node;
  const content = node.content
    .filter(
      (child) =>
        !(
          isRecord(child) &&
          typeof child.type === "string" &&
          IMAGE_NODE_TYPES.has(child.type) &&
          !isSafeContentImageSrc(isRecord(child.attrs) ? child.attrs.src : null)
        ),
    )
    .map((child) => stripUnsafeImages(child));
  return { ...node, content };
}

export const entryContentSchema = z
  .object({
    type: z.string(),
    content: z.array(z.any()).optional(),
  })
  .passthrough()
  .superRefine((value, ctx) => {
    if (contentDepthExceeds(value, ENTRY_CONTENT_MAX_DEPTH)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Content is nested too deeply",
      });
      return;
    }
    if (new TextEncoder().encode(JSON.stringify(value)).length > ENTRY_CONTENT_MAX_BYTES) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Content is too large",
      });
    }
  })
  .transform((value) => stripUnsafeImages(value));

/** Schedules must land between now and a year out; the cron publishes within minutes. */
const SCHEDULE_MAX_MS = 366 * 24 * 60 * 60 * 1000;
export const scheduledAtSchema = z.coerce
  .date()
  .refine((date) => date.getTime() > Date.now(), "Schedule a time in the future")
  .refine(
    (date) => date.getTime() < Date.now() + SCHEDULE_MAX_MS,
    "Schedule within the next year",
  );

/** Credited authors in display order; each must belong to the workspace. */
const authorIdsSchema = z
  .array(z.string().min(1))
  .min(1, "Add at least one author")
  .max(10)
  .transform((ids) => [...new Set(ids)]);

export const createEntrySchema = z.object({
  slug: bySlugSchema.shape.slug,
  title: z.string().min(1).max(256),
  content: entryContentSchema,
  summary: z.string().max(512).optional(),
  coverImage: z.string().url().optional(),
  tags: z.array(z.string()).optional(),
  relatedPostIds: z
    .array(z.string().min(1))
    .max(20)
    .transform((ids) => [...new Set(ids)])
    .optional(),
  status: z.enum(["draft", "published"]).optional(),
  scheduledAt: scheduledAtSchema.optional(),
  authorIds: authorIdsSchema.optional(),
});

export const entrySlugSchema = z
  .string()
  .trim()
  .min(1, "URL can't be empty")
  .max(120, "URL is too long")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use lowercase letters, numbers and single hyphens",
  );

export const updateEntrySchema = z.object({
  slug: bySlugSchema.shape.slug,
  entryId: z.string().min(1),
  title: z.string().min(1).max(256).optional(),
  content: entryContentSchema.optional(),
  summary: z.string().max(512).optional().nullable(),
  coverImage: z.string().url().optional().nullable(),
  tags: z.array(z.string()).optional(),
  relatedPostIds: z
    .array(z.string().min(1))
    .max(20)
    .transform((ids) => [...new Set(ids)])
    .optional(),
  status: z.enum(["draft", "published"]).optional(),
  /** Null clears the schedule; omitted leaves it unchanged. */
  scheduledAt: scheduledAtSchema.nullable().optional(),
  /** Public URL segment: `/changelog/p/{entrySlug}`. */
  entrySlug: entrySlugSchema.optional(),
  authorIds: authorIdsSchema.optional(),
  /** Keeps the entry above newer ones on the portal changelog. */
  isPinned: z.boolean().optional(),
  /** Highlights the entry on the portal changelog. */
  isFeatured: z.boolean().optional(),
});

export const aiToneSchema = z.enum(["user-friendly", "technical", "brief"]);
export const aiDetailLevelSchema = z.enum(["standard", "detailed"]);

export const aiChatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(4000),
});

export const aiChatIntentSchema = z.enum([
  "conversation",
  "ask",
  "rewrite",
  "patch",
  "tags",
]);

export const changelogAiStoredMessageSchema = z.object({
  id: z.string().min(1).max(128),
  role: z.enum(["user", "assistant"]),
  content: z.string().max(20000),
  attachedTitles: z.array(z.string().max(256)).max(20).optional(),
  status: z.literal("error").optional(),
  activity: aiChatIntentSchema.optional(),
  durationMs: z.number().int().min(0).max(600000).optional(),
  suggestedTags: z.array(z.string().max(64)).max(20).optional(),
  effect: z.string().max(256).optional(),
});

export const aiConversationsListSchema = z.object({
  slug: bySlugSchema.shape.slug,
  limit: z.number().int().min(1).max(50).optional(),
});

export const aiConversationGetSchema = z.object({
  slug: bySlugSchema.shape.slug,
  conversationId: z.string().min(1),
});

export const aiConversationSaveSchema = z.object({
  slug: bySlugSchema.shape.slug,
  conversationId: z.string().min(1).optional(),
  entryId: z.string().min(1).nullable().optional(),
  title: z.string().min(1).max(120),
  messages: z.array(changelogAiStoredMessageSchema).max(24),
  selectedPostIds: z.array(z.string().min(1)).max(20),
  pendingTagNames: z.array(z.string().min(1).max(64)).max(4),
});

export const aiConversationDeleteSchema = aiConversationGetSchema;

export const aiAssistSchema = z
  .object({
    slug: bySlugSchema.shape.slug,
    action: z.enum([
      "prompt",
      "chat",
      "format",
      "improve",
      "expand",
      "summary",
      "generateFromPosts",
    ]),
    prompt: z.string().min(1).max(2000).optional(),
    title: z.string().max(256).optional(),
    summary: z.string().max(512).optional(),
    contentMarkdown: z.string().min(1).max(20000).optional(),
    sourcePostIds: z.array(z.string().min(1)).min(1).max(20).optional(),
    tone: aiToneSchema.optional(),
    detailLevel: aiDetailLevelSchema.optional(),
    messages: z.array(aiChatMessageSchema).max(20).optional(),
    intent: aiChatIntentSchema.optional(),
    selectionMarkdown: z.string().min(1).max(8000).optional(),
    githubUrls: z.array(z.string().url().max(500)).max(10).optional(),
    availableTagNames: z.array(z.string().min(1).max(40)).max(30).optional(),
    selectedTagNames: z.array(z.string().min(1).max(64)).max(30).optional(),
    pendingTagNames: z.array(z.string().min(1).max(64)).max(4).optional(),
  })
  .superRefine((val, ctx) => {
    if ((val.action === "prompt" || val.action === "chat") && !val.prompt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Prompt is required for this action",
        path: ["prompt"],
      });
    }
    if (val.action === "generateFromPosts") {
      if (!val.sourcePostIds || val.sourcePostIds.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "sourcePostIds is required for action=generateFromPosts",
          path: ["sourcePostIds"],
        });
      }
    }
    if (
      val.action !== "prompt" &&
      val.action !== "chat" &&
      val.action !== "generateFromPosts" &&
      !val.contentMarkdown
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "contentMarkdown is required for this action",
        path: ["contentMarkdown"],
      });
    }
    if (val.intent === "patch" && !val.selectionMarkdown?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "selectionMarkdown is required for intent=patch",
        path: ["selectionMarkdown"],
      });
    }
  });

export const aiSourcePostsListSchema = z.object({
  slug: bySlugSchema.shape.slug,
  limit: z.number().int().min(1).max(50).optional(),
});

const notraStatuses = ["draft", "published"] as const;

export const importNotraSchema = z
  .object({
    slug: bySlugSchema.shape.slug,
    apiKey: z.string().min(1, "Notra API key is required").max(512).optional(),
    organizationId: z
      .string()
      .min(1, "Notra organization ID is required")
      .max(128)
      .optional(),
    useStoredConnection: z.boolean().optional(),
    status: z.array(z.enum(notraStatuses)).min(1).max(2).optional(),
    limit: z.number().int().min(1).max(100).optional(),
    maxPages: z.number().int().min(1).max(50).optional(),
    mode: z.enum(["upsert", "create_only"]).optional(),
    publishBehavior: z.enum(["preserve", "draft_only"]).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.useStoredConnection) return;
    if (!val.organizationId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Notra organization ID is required",
        path: ["organizationId"],
      });
    }
    if (!val.apiKey) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Notra API key is required",
        path: ["apiKey"],
      });
    }
  });

export const getNotraConnectionSchema = z.object({
  slug: bySlugSchema.shape.slug,
});

export const saveNotraConnectionSchema = z.object({
  slug: bySlugSchema.shape.slug,
  apiKey: z.string().min(1, "Notra API key is required").max(512),
  organizationId: z
    .string()
    .min(1, "Notra organization ID is required")
    .max(128),
});

export const deleteNotraConnectionSchema = z.object({
  slug: bySlugSchema.shape.slug,
});
