import { FolderSection } from "@/components/landing/folder-section";
import { CountPill, SectionHeading } from "@/components/seo/section";
import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import { INTEGRATIONS } from "@/lib/data/programmatic/matrix";
import { IntegrationsIndexHero } from "@/components/integrations/index";
import IntegrationsList from "@/components/integrations/list";

export const metadata: Metadata = createPageMetadata({
  title: "Integrations | Connect Featul with your tools",
  description:
    "Connect Featul with Slack, Discord, Notra, and more. Browse setup guides and keep feedback flowing where your team already works.",
  path: "/integrations",
});

export default function IntegrationsIndexPage() {
  const items = [...INTEGRATIONS].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <main className="min-h-screen overflow-x-clip">
      <IntegrationsIndexHero />
      <FolderSection label="Integrations" surface="sky">
        <SectionHeading
          title="All available connections"
          description="Open any integration for setup steps, benefits, and how it fits into your Featul workflow."
          aside={<CountPill>{items.length} integrations</CountPill>}
        />
        <div className="mt-10">
          <IntegrationsList items={items} />
        </div>
      </FolderSection>
    </main>
  );
}
