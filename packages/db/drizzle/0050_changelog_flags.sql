ALTER TABLE "changelog_entry" ADD COLUMN "is_pinned" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "changelog_entry" ADD COLUMN "is_featured" boolean DEFAULT false NOT NULL;