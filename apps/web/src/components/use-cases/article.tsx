import Link from "next/link";
import { SITE_URL } from "@/config/seo";
import type { UseCaseArticle } from "@/content/use-cases";
import { buildUseCasesBreadcrumbSchema } from "@/lib/schema";
import { serializeJsonLd } from "@/lib/security";
import { UseCaseDetailShell } from "@/components/use-cases/shell";

/** Renders a hand-written use case article from `@/content/use-cases`. */
export function UseCaseArticleView({ article }: { article: UseCaseArticle }) {
  const breadcrumbSchema = buildUseCasesBreadcrumbSchema({
    siteUrl: SITE_URL,
    slug: article.slug,
    name: article.title,
  });

  return (
    <>
      <script
        id="usecase-breadcrumb-jsonld"
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema) }}
      />
      <UseCaseDetailShell
        badge={article.badge}
        title={article.title}
        description={article.description}
      >
        <article className="divide-y-[1.5px] divide-border text-left">
          {article.sections.map((section) => (
            <section
              key={section.title}
              className="grid gap-4 py-10 first:pt-0 last:pb-0 sm:py-12 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-14"
            >
              <h2 className="text-balance text-2xl font-bold leading-[1.1] sm:text-3xl">
                {section.title}
              </h2>
              <div className="max-w-2xl space-y-4 text-base leading-7 text-muted-foreground sm:text-[17px]">
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
                {section.list ? (
                  <ul className="ml-5 list-disc space-y-2 marker:text-primary">
                    {section.list.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : null}
                {section.links ? (
                  <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2">
                    {section.links.map((link, linkIndex) => (
                      <Link
                        key={link.label}
                        href={link.href}
                        className={`${linkIndex === 0 ? "text-primary" : "text-foreground"} font-semibold underline-offset-4 hover:underline`}
                      >
                        {link.label}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            </section>
          ))}
        </article>
      </UseCaseDetailShell>
    </>
  );
}
