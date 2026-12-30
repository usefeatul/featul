CREATE TABLE "help_article_redirect" (
	"workspace_id" text NOT NULL,
	"locale" text NOT NULL,
	"slug" text NOT NULL,
	"article_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "help_article_redirect_workspace_id_locale_slug_pk" PRIMARY KEY("workspace_id","locale","slug")
);
--> statement-breakpoint
ALTER TABLE "help_article_translation" ADD COLUMN "slug" text;--> statement-breakpoint
ALTER TABLE "help_article_redirect" ADD CONSTRAINT "help_article_redirect_workspace_id_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspace"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "help_article_redirect" ADD CONSTRAINT "help_article_redirect_article_id_help_article_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."help_article"("id") ON DELETE cascade ON UPDATE no action;