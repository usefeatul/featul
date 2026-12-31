import { FolderSection } from "@/components/landing/folder-section";
import { Plate } from "@/components/landing/print";
import { cardClass } from "@/components/landing/shared";
import type { ToneName } from "@/components/landing/tones";
import type { ComponentType, SVGProps } from "react";
import type { Alternative } from "@/config/alternatives";
import { ShieldIcon } from "@featul/ui/icons/shield";
import { SetupIcon } from "@featul/ui/icons/setup";
import { FeatherIcon } from "@featul/ui/icons/feather";
import { ChartIcon } from "@featul/ui/icons/chart";
import { UsersIcon } from "@featul/ui/icons/users";
import { BookmarkIcon } from "@featul/ui/icons/bookmark";
import { cn } from "@featul/ui/lib/utils";
import { SectionHeading, } from "./section";

type IconComponent = ComponentType<SVGProps<SVGSVGElement> & { opacity?: number }>;

const POINT_ICONS: IconComponent[] = [
  ShieldIcon,
  SetupIcon,
  FeatherIcon,
  ChartIcon,
  UsersIcon,
  BookmarkIcon,
];

/** Print colours in turn; lilac is left out because the section itself is lilac. */
const PLATE_TONES: Exclude<ToneName, "blue" | "lilac">[] = ["sky", "apricot", "mint", "yellow"];

const DEFAULT_VICTORY_POINTS = [
  "EU hosting and GDPR-friendly defaults out of the box",
  "Unified feedback boards, public roadmap, and changelog",
  "Faster setup without enterprise implementation overhead",
];

export default function WhyBetter({ alt }: { alt: Alternative }) {
  const victoryPoints = (alt.victoryPoints?.length ? alt.victoryPoints : DEFAULT_VICTORY_POINTS).slice(0, 4);
  const tagline = alt.tagline?.toLowerCase() || "product feedback";

  return (
    <FolderSection label="Why Featul" surface="lilac" data-component="WhyBetter" contentClassName="flex flex-col gap-8 sm:gap-10">
      <SectionHeading
        title={<>Why do teams choose Featul over {alt.name}?</>}
        lead={
          alt.snapshotLead ??
          `${alt.name} is known for ${tagline}. Featul is a strong ${alt.name} alternative when you want privacy-first defaults, a connected feedback-to-changelog workflow, and less setup overhead.`
        }
      />

      <ul className={cn("grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-4 lg:gap-6", victoryPoints.length === 3 && "lg:grid-cols-3")}>
        {victoryPoints.map((point, index) => {
          const Icon = POINT_ICONS[index % POINT_ICONS.length]!;
          return (
            <li key={point} className={cn(cardClass, "flex min-w-0 flex-col p-6")}>
              <Plate tone={PLATE_TONES[index % PLATE_TONES.length]!} className="flex size-12 shrink-0 items-center justify-center">
                <Icon className="relative size-6 text-[#0B1E40]" opacity={1} />
              </Plate>
              <div className="flex flex-col gap-2 pt-5">
                <h3 className="text-[19px] font-semibold leading-6 tracking-[-0.01em] text-[#0B1E40]">{point.replace(/\.$/, "").trim()}</h3>
                <p className="text-base leading-6.25 text-[#5B6477]">
                  Compared with {alt.name}, this helps product teams move from raw feedback to shipped updates without juggling separate tools.
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </FolderSection>
  );
}
