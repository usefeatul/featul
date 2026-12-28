import { CardGrid, cellBodyClass, cellClass, cellTextClass, cellTitleClass } from "@/components/landing/card-grid";
import { FolderSection } from "@/components/landing/folder-section";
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

      <CardGrid cols={victoryPoints.length === 3 ? 3 : 2}>
        {victoryPoints.map((point, index) => {
          const Icon = POINT_ICONS[index % POINT_ICONS.length]!;
          return (
            <li key={point} className={cellClass}>
              <div className={cellBodyClass}>
                <Icon className="size-6 text-primary" opacity={1} />
                <h3 className={cn("mt-4", cellTitleClass)}>{point.replace(/\.$/, "").trim()}</h3>
                <p className={cellTextClass}>
                  Compared with {alt.name}, this helps product teams move from raw feedback to shipped updates without juggling separate tools.
                </p>
              </div>
            </li>
          );
        })}
      </CardGrid>
    </FolderSection>
  );
}
