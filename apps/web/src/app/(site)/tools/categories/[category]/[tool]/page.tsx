import type { Metadata } from "next";
import React from "react";
import { notFound } from "next/navigation";
import { FolderSection } from "@/components/landing/folder-section";
import ToolsPageShell from "@/components/tools/global/shell";
import {
  getCategoryBySlug,
  getToolBySlugs,
  getAllToolParams,
} from "@/types/tools";
import { TOOL_COMPONENTS } from "@/types/registry";
import ToolTemplate from "@/components/tools/global/template";
import ToolSurface from "@/components/tools/global/surface";
import { createArticleMetadata } from "@/lib/seo";
import { serializeJsonLd } from "@/lib/security";
import { SITE_URL } from "@/config/seo";
import {
  buildToolFaqSchema,
  buildBreadcrumbSchema,
} from "@/lib/schema";
import { getRelatedPages } from "@/lib/seo/interlink";
import { RelatedLinks } from "@/components/seo/links";

type Props = { params: Promise<{ category: string; tool: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, tool: toolSlug } = await params;
  const cat = getCategoryBySlug(category);
  const tool = getToolBySlugs(category, toolSlug);
  if (!cat || !tool) return { title: "Tool" };
  return createArticleMetadata({
    title: tool.name,
    description: tool.description,
    path: `/tools/categories/${category}/${toolSlug}`,
  });
}

export default async function ToolPage({ params }: Props) {
  const { category, tool: toolSlug } = await params;
  const tool = getToolBySlugs(category, toolSlug);
  if (!tool) return notFound();
  const ToolComponent = TOOL_COMPONENTS[category]?.[toolSlug];

  const cat = getCategoryBySlug(category);
  const faqSchema = buildToolFaqSchema({
    tool,
    categoryName: cat?.name || "Tools",
  });
  const breadcrumbSchema = buildBreadcrumbSchema({
    siteUrl: SITE_URL,
    categorySlug: category,
    categoryName: cat?.name || category,
    toolSlug,
    toolName: tool.name,
  });
  const relatedLinks = getRelatedPages({
    currentSlug: toolSlug,
    currentType: "tool",
  });

  return (
    <ToolsPageShell
      dataComponent="ToolDetail"
      title={tool.name}
      description={tool.description}
    >
      <script
        id="tool-faq-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqSchema) }}
      />
      <script
        id="tool-breadcrumb-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(breadcrumbSchema),
        }}
      />
      <ToolSurface>
        {/* A tool's guide section ends this one flush, so it drops its own bottom padding. */}
        <FolderSection
          label="Try it"
          className="mt-0"
          contentClassName="has-[[data-component=ToolGuide]]:pb-0 sm:has-[[data-component=ToolGuide]]:pb-0"
        >
          {ToolComponent ? <ToolComponent /> : <ToolTemplate tool={tool} />}
        </FolderSection>
        {relatedLinks.length > 0 ? (
          <FolderSection
            label="Explore"
            surface="sky"
            contentClassName="[&>section]:border-0 [&>section]:py-0"
          >
            <RelatedLinks links={relatedLinks} title="Related resources" />
          </FolderSection>
        ) : null}
      </ToolSurface>
    </ToolsPageShell>
  );
}

export function generateStaticParams() {
  return getAllToolParams();
}
