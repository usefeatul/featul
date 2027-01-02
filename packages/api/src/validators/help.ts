import { z } from "zod";
import { bySlugSchema, entryContentSchema } from "./changelog";
import { HELP_ORIGINAL_LOCALE, HELP_TRANSLATION_LOCALE_CODES } from "../help/locales";

export const HELP_COLLECTION_ICONS = [
  "book",
  "bolt",
  "card",
  "user",
  "settings",
  "puzzle",
  "shield",
  "chat",
  "sparkles",
  "bulb",
] as const;

const slug = bySlugSchema.shape.slug;
const icon = z.enum(HELP_COLLECTION_ICONS);

export const helpCollectionCreateSchema = z.object({
  slug,
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(240).optional(),
  icon: icon.optional(),
});

export const helpCollectionUpdateSchema = z.object({
  slug,
  collectionId: z.string().min(1),
  name: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().max(240).nullable().optional(),
  icon: icon.optional(),
});

export const helpReorderSchema = z.object({
  slug,
  ids: z.array(z.string().min(1)).min(1).max(500),
});

/** Drops an article into a collection (or none) at a spot: `ids` is that group's new order. */
export const helpArticleMoveSchema = z.object({
  slug,
  articleId: z.string().min(1),
  collectionId: z.string().min(1).nullable(),
  ids: z.array(z.string().min(1)).min(1).max(500),
});

export const helpArticleCreateSchema = z.object({
  slug,
  title: z.string().trim().min(1).max(200),
  summary: z.string().trim().max(300).optional(),
  content: entryContentSchema,
  collectionId: z.string().min(1).nullable().optional(),
  status: z.enum(["draft", "published"]).optional(),
});

export const helpArticleUpdateSchema = z.object({
  slug,
  articleId: z.string().min(1),
  title: z.string().trim().min(1).max(200).optional(),
  summary: z.string().trim().max(300).nullable().optional(),
  content: entryContentSchema.optional(),
  collectionId: z.string().min(1).nullable().optional(),
  status: z.enum(["draft", "published"]).optional(),
});

export const helpArticleIdSchema = z.object({
  slug,
  articleId: z.string().min(1),
});

export const helpSearchSchema = z.object({
  slug,
  q: z.string().max(120),
  limit: z.coerce.number().int().min(1).max(20).optional(),
});

/** One published article for the portal's side peek, by its address words and language. */
export const helpArticleReadSchema = z.object({
  slug,
  article: z.string().min(1).max(200),
  locale: z.enum([HELP_ORIGINAL_LOCALE, ...HELP_TRANSLATION_LOCALE_CODES]).optional(),
});

export const helpFeedbackSchema = z.object({
  slug,
  articleId: z.string().min(1),
  helpful: z.boolean(),
  /** Set when the visitor flips their earlier answer, so the old vote is taken back. */
  previous: z.boolean().optional(),
});

export const helpVisibilitySchema = z.object({ slug, isVisible: z.boolean() });

export const helpCollectionIdSchema = z.object({
  slug,
  collectionId: z.string().min(1),
});

export const helpArticlesDeleteSchema = z.object({
  slug,
  articleIds: z.array(z.string().min(1)).min(1).max(200),
});

export const helpArticlesStatusSchema = helpArticlesDeleteSchema.extend({
  status: z.enum(["draft", "published"]),
});

/** A settled public search, sent once the visitor stops typing or opens a result. */
export const helpTrackSearchSchema = z.object({
  slug,
  q: z.string().trim().min(2).max(120),
});

export const helpAskSchema = z.object({
  slug,
  question: z.string().trim().min(3).max(300),
  /** The question and answer just before this one, so a follow-up can lean on them. */
  previous: z
    .object({
      question: z.string().trim().min(3).max(300),
      answer: z.string().trim().min(1).max(2000),
    })
    .optional(),
});

/** Sends one link in an article to another address, or back again to undo. */
export const helpLinkRepointSchema = z.object({
  slug,
  articleId: z.string().min(1).max(64),
  from: z.string().max(2048),
  to: z.string().trim().min(1).max(2048),
});

/** Adds a link to the article to the end of a changelog draft. */
export const helpChangelogLinkSchema = z.object({
  slug,
  articleId: z.string().min(1).max(64),
  entryId: z.string().min(1).max(64),
  href: z.string().url().max(2048),
});

export const helpArticleAnalyticsSchema = z.object({
  slug,
  articleId: z.string().min(1).max(64),
  days: z.coerce
    .number()
    .int()
    .refine((d): d is 7 | 30 | 90 => [7, 30, 90].includes(d))
    .default(30),
});

/** Proposal items the user kept after an import scan; bodies are Markdown. */
export const helpImportApplySchema = z.object({
  slug,
  collections: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(80),
        description: z.string().trim().max(240).optional(),
        icon: icon.optional(),
      }),
    )
    .max(8),
  articles: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(200),
        summary: z.string().trim().max(300).optional(),
        collection: z.string().trim().max(80).optional(),
        body: z.string().trim().min(1).max(20_000),
      }),
    )
    .min(1)
    .max(30),
});

const articleId = z.string().min(1);
const translationLocale = z.enum(HELP_TRANSLATION_LOCALE_CODES);
const anyLocale = z.enum([HELP_ORIGINAL_LOCALE, ...HELP_TRANSLATION_LOCALE_CODES]);

export const helpAuthorsSchema = z.object({
  slug,
  articleId,
  userIds: z.array(z.string().min(1)).min(1).max(20),
});

export const helpTranslationSchema = z.object({ slug, articleId, locale: translationLocale });

export const helpTranslationCreateSchema = helpTranslationSchema.extend({
  /** `ai` starts from a machine translation to be checked; `blank` from nothing. */
  from: z.enum(["blank", "ai"]),
});

export const helpTranslationUpdateSchema = helpTranslationSchema.extend({
  title: z.string().trim().max(200).optional(),
  summary: z.string().trim().max(300).nullable().optional(),
  content: entryContentSchema.optional(),
  status: z.enum(["draft", "published"]).optional(),
  /** Checked against the original as it is now. */
  upToDate: z.literal(true).optional(),
});

export const helpVersionsSchema = z.object({ slug, articleId, locale: anyLocale });

/** The words at the end of one language's address. Empty puts a translation back on the original's. */
export const helpArticleAddressSchema = z.object({ slug, articleId, locale: anyLocale, address: z.string().trim().max(120) });

export const helpVersionSchema = z.object({ slug, articleId, versionId: z.string().min(1) });

const gapQuery = z.string().trim().min(2).max(120);

/** Answered needs the article; Dismissed may say why; Open takes neither. */
export const helpSearchGapSetSchema = z.object({
  slug,
  query: gapQuery,
  status: z.enum(["open", "answered", "dismissed"]),
  articleId: z.string().min(1).max(64).optional(),
  reason: z.enum(["off-topic", "typo", "vague", "spam"]).nullable().optional(),
});

export const helpSearchGapDraftSchema = z.object({ slug, query: gapQuery });
