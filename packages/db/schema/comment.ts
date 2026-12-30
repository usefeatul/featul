import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  json,
  uuid,
  uniqueIndex,
  foreignKey,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createId } from "@paralleldrive/cuid2";
import { post } from "./post";
import { user } from "./auth";
import { widgetUser } from "./widget";
import { fingerprintColumn } from "./shared";

export const comment = pgTable(
  "comment",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    postId: text("post_id")
      .notNull()
      .references(() => post.id, { onDelete: "cascade" }),
    parentId: text("parent_id"),
    content: text("content").notNull(),
    authorId: text("author_id").references(() => user.id, {
      onDelete: "set null",
    }),
    widgetUserId: text("widget_user_id").references(() => widgetUser.id, {
      onDelete: "set null",
    }),
    authorName: text("author_name"),
    authorEmail: text("author_email"),
    isAnonymous: boolean("is_anonymous").default(false),
    status: text("status", {
      enum: ["published", "pending", "spam", "deleted", "hidden"],
    }).default("published"),
    upvotes: integer("upvotes").default(0),
    downvotes: integer("downvotes").default(0),
    replyCount: integer("reply_count").default(0),
    depth: integer("depth").default(0),
    isPinned: boolean("is_pinned").default(false),
    isInternal: boolean("is_internal").notNull().default(false),
    isEdited: boolean("is_edited").default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    editedAt: timestamp("edited_at"),
    moderatedBy: text("moderated_by").references(() => user.id),
    moderatedAt: timestamp("moderated_at"),
    moderationReason: text("moderation_reason"),
    metadata: json("metadata").$type<{
      attachments?: { name: string; url: string; type: string }[];
      mentions?: string[];
      editHistory?: { content: string; editedAt: string }[];
      fingerprint?: string;
      importSourceId?: string;
      /** "markdown" when written in the team's rich text editor; absent means plain text. */
      format?: "markdown";
    }>(),
  },
  (table) =>
    ({
      commentParentFk: foreignKey({
        columns: [table.parentId],
        foreignColumns: [table.id],
        name: "comment_parent_id_comment_id_fk",
      }).onDelete("cascade"),
    }) as const,
);

// Comment reactions (beyond upvote/downvote)
export const commentReaction = pgTable(
  "comment_reaction",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    commentId: text("comment_id")
      .notNull()
      .references(() => comment.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    widgetUserId: text("widget_user_id").references(() => widgetUser.id, {
      onDelete: "cascade",
    }),
    type: text("type", {
      enum: ["upvote", "downvote"],
    }).notNull(),
    ...fingerprintColumn,
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) =>
    ({
      commentReactionUnique: uniqueIndex(
        "comment_reaction_comment_user_type_unique",
      ).on(table.commentId, table.userId, table.type),
      commentReactionWidgetUserUnique: uniqueIndex(
        "comment_reaction_comment_widget_user_type_unique",
      ).on(table.commentId, table.widgetUserId, table.type),
    }) as const,
);

// Emoji reactions are independent of the existing upvote/downvote records.
export const commentEmojiReaction = pgTable(
  "comment_emoji_reaction",
  {
    id: text("id").primaryKey().$defaultFn(() => createId()),
    commentId: text("comment_id").notNull().references(() => comment.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    fingerprint: text("fingerprint"),
    emoji: text("emoji").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("comment_emoji_user_unique").on(table.commentId, table.userId, table.emoji),
    uniqueIndex("comment_emoji_fingerprint_unique").on(table.commentId, table.fingerprint, table.emoji),
    check("comment_emoji_actor_check", sql`(${table.userId} is not null) <> (${table.fingerprint} is not null)`),
  ],
);

// Comment mentions for notifications
export const commentMention = pgTable("comment_mention", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  commentId: text("comment_id")
    .notNull()
    .references(() => comment.id, { onDelete: "cascade" }),
  mentionedUserId: text("mentioned_user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  mentionedBy: text("mentioned_by")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),

  isRead: boolean("is_read").default(false),
  /** Set when the mentioned person archives it from their inbox. */
  archivedAt: timestamp("archived_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Comment reports for moderation
export const commentReport = pgTable(
  "comment_report",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    commentId: text("comment_id")
      .notNull()
      .references(() => comment.id, { onDelete: "cascade" }),
    reportedBy: text("reported_by").references(() => user.id, {
      onDelete: "set null",
    }),

    reason: text("reason", {
      enum: ["spam", "harassment", "inappropriate", "off_topic", "other"],
    }).notNull(),
    description: text("description"),

    status: text("status", {
      enum: ["pending", "reviewed", "resolved", "dismissed"],
    }).default("pending"),

    reviewedBy: text("reviewed_by").references(() => user.id),
    reviewedAt: timestamp("reviewed_at"),
    resolution: text("resolution"),

    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) =>
    ({
      // One report per user per item; repeats must not re-notify the owner.
      commentReportCommentReporterUnique: uniqueIndex("comment_report_comment_reporter_unique").on(
        table.commentId,
        table.reportedBy,
      ),
    }) as const,
);

export type Comment = typeof comment.$inferSelect;
export type CommentReaction = typeof commentReaction.$inferSelect;
export type CommentMention = typeof commentMention.$inferSelect;
export type CommentReport = typeof commentReport.$inferSelect;
