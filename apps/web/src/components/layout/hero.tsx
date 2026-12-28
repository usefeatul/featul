"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { PageHero } from "@/components/landing/page-hero";
import { PhoneScene } from "@/components/landing/phone-scenes";
import { cn } from "@featul/ui/lib/utils";

type SkyMarketingHeroProps = {
  children: ReactNode;
  beforeBanner?: ReactNode;
  dataComponent?: string;
  imageAlt?: string;
  className?: string;
  bannerClassName?: string;
};

/** A folder hero with the product peeking out of the bottom of it. */
export function SkyMarketingHero({
  children,
  beforeBanner,
  dataComponent = "SkyMarketingHero",
  imageAlt = "Featul dashboard preview",
  className,
  bannerClassName,
}: SkyMarketingHeroProps) {
  return (
    <div data-component={dataComponent}>
      <PageHero className={className}>
        <div>{children}</div>
        {beforeBanner}
        <div
          data-component={`${dataComponent}Banner`}
          className={cn(
            "relative -mb-10 mt-6 w-full max-w-5xl self-center overflow-hidden rounded-t-[18px] border-x-[5px] border-t-[5px] border-white/50 bg-white [box-shadow:#05193C40_0_2px_6px,#05193C59_0_24px_60px] sm:-mb-14",
            bannerClassName,
          )}
        >
          <PhoneScene name="feedback" label={imageAlt} className="pb-3 md:hidden" />
          <Image
            src="/landing/app-hero.webp"
            alt={imageAlt}
            width={1760}
            height={1100}
            priority
            sizes="(max-width: 1100px) 100vw, 1024px"
            className="hidden h-96 w-full object-cover object-left-top md:block"
          />
        </div>
      </PageHero>
    </div>
  );
}
