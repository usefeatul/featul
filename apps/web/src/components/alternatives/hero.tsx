import { SkyMarketingHero } from "@/components/layout/hero";
import type { Alternative } from "@/config/alternatives";
import { getAltDescription } from "@/types/descriptions";
import { AlternativeHeroContent } from "./content";

export function AlternativeHero({ alt }: { alt: Alternative }) {
  return (
    <SkyMarketingHero dataComponent="AlternativeHero">
      <AlternativeHeroContent
        name={alt.name}
        description={getAltDescription(alt.slug, "first")}
        heroTitle={alt.heroTitle}
        heroKicker={alt.heroKicker}
      />
    </SkyMarketingHero>
  );
}
