CREATE TABLE "help_search_gap" (
	"workspace_id" text NOT NULL,
	"query" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"article_id" text,
	"reason" text,
	"updated_by" text,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "help_search_gap_workspace_id_query_pk" PRIMARY KEY("workspace_id","query")
);
--> statement-breakpoint
ALTER TABLE "help_search_gap" ADD CONSTRAINT "help_search_gap_workspace_id_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspace"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "help_search_gap" ADD CONSTRAINT "help_search_gap_article_id_help_article_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."help_article"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "help_search_gap" ADD CONSTRAINT "help_search_gap_updated_by_user_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "help_search_gap_article_idx" ON "help_search_gap" USING btree ("article_id");