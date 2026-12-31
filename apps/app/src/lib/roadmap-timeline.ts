import type { RequestItemData } from "@/types/request";

export type TimelineStatus = "planned" | "progress" | "completed";

/** Where an idea sits on the timeline, in calendar days ("2026-12-01"). */
export type TimelineBar = {
  status: TimelineStatus;
  start: string;
  end: string;
  /** Under way with no end planned: the bar fades out instead of stopping. */
  openEnd: boolean;
  /** The team set the dates themselves, rather than them coming from the idea's history. */
  planned: boolean;
};

export type RoadmapTimelineData = {
  /** The first day of the first month shown. */
  from: string;
  months: number;
  today: string;
  rows: Array<{ item: RequestItemData; bar: TimelineBar }>;
  /** Planned ideas with no dates yet, listed under the timeline. */
  unscheduled: RequestItemData[];
};
