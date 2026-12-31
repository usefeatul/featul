import { cn } from "@featul/ui/lib/utils";
import type { HTMLAttributes } from "react";
import { sanitizeBlogHtml } from "@/lib/security";
import { tableClass, tableWrapClass } from "@/components/landing/shared";

type ProseProps = HTMLAttributes<HTMLElement> & {
  as?: "article";
  html?: string;
};

/** Gives tables in the post body the site's one table style. Runs on already sanitised HTML. */
function styleTables(html: string) {
  return html
    .replace(
      /<table\b[^>]*>/g,
      `<div class="not-prose my-8 ${tableWrapClass}"><table class="${tableClass} min-w-[30rem]">`,
    )
    .replace(/<\/table>/g, "</table></div>");
}

export function Prose({ children, html, className }: ProseProps) {
  const safeHtml = html ? styleTables(sanitizeBlogHtml(html)) : "";
  return (
    <article
      className={cn(
        "prose max-w-none text-left [--tw-prose-body:var(--foreground)] [--tw-prose-bold:var(--foreground)] [--tw-prose-bullets:var(--primary)] [--tw-prose-captions:var(--muted-foreground)] [--tw-prose-code:var(--foreground)] [--tw-prose-counters:var(--muted-foreground)] [--tw-prose-headings:var(--foreground)] [--tw-prose-hr:var(--border)] [--tw-prose-links:var(--primary)] [--tw-prose-pre-bg:#0B1E40] [--tw-prose-pre-code:#EAF3FF] [--tw-prose-quote-borders:#E2976A] [--tw-prose-quotes:var(--foreground)] prose-h1:text-3xl prose-h1:font-bold prose-h2:text-3xl prose-h2:font-bold prose-h3:text-xl prose-h3:font-semibold prose-p:leading-8 prose-p:text-foreground/85 prose-li:leading-7 prose-li:text-foreground/85 prose-h2:scroll-mt-28 prose-h3:scroll-mt-28 prose-pre:rounded-lg prose-img:mx-0 prose-figure:mx-0 prose-img:rounded-[4px] [&>div>:first-child]:mt-0",
        className
      )}
      data-component="BlogProse"
    >
      {safeHtml ? <div dangerouslySetInnerHTML={{ __html: safeHtml }} /> : children}
    </article>
  );
}
