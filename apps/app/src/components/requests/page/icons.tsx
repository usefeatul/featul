import type { SVGProps } from "react";
import {
  AccountIcon,
  ArticleIcon,
  BoardIcon,
  CalendarDays,
  CloseSideIcon,
  ExpandIcon as ExpandFilledIcon,
  PanelIcon,
  StepDownIcon,
  StepUpIcon,
  CollectIcon,
  EyeIcon,
  FlagIcon,
  LinkIcon,
  MergeIcon,
  StarIcon,
  TagIcon,
  UpvoteIcon,
} from "@/components/global/icons";

/** The property and section icons, drawn in the current colour. Controls (arrows, close, expand) stay as outlines. */
type IconProps = SVGProps<SVGSVGElement>;

function Svg({ children, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={16} height={16} aria-hidden {...props}>
      {children}
    </svg>
  );
}

const line = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const StatusPropIcon = (props: IconProps) => (
  <Svg {...props}>
    <circle cx="12" cy="12" r="9" fill="currentColor" opacity={0.4} />
    <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
  </Svg>
);

/* Properties use the app's filled icons, so the page matches the activity and the sidebar. */
export const VotesPropIcon = UpvoteIcon;
export const BoardPropIcon = BoardIcon;
export const TagsPropIcon = TagIcon;
export const PersonPropIcon = AccountIcon;
export const CalendarPropIcon = CalendarDays;
export const LinkPropIcon = LinkIcon;
export const MergePropIcon = MergeIcon;
export const EyePropIcon = EyeIcon;
export const FlagPropIcon = FlagIcon;

export const PlusPropIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M12 6v12M6 12h12" {...line} />
  </Svg>
);

export const ChevronPropIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="m9 6 6 6-6 6" {...line} />
  </Svg>
);

export const DocPropIcon = ArticleIcon;
export const CommentPropIcon = CollectIcon;

/** Always solid; the bar colours it when the request is featured. */
export const StarPropIcon = StarIcon;

export const ClosePeekIcon = CloseSideIcon;

export const ExpandIcon = ExpandFilledIcon;

export const SidePeekIcon = (props: IconProps) => <PanelIcon side="right" {...props} />;

export const UpIcon = StepUpIcon;

export const DownIcon = StepDownIcon;

export const DotsIcon = (props: IconProps) => (
  <Svg {...props}>
    <circle cx="5" cy="12" r="1.7" fill="currentColor" />
    <circle cx="12" cy="12" r="1.7" fill="currentColor" />
    <circle cx="19" cy="12" r="1.7" fill="currentColor" />
  </Svg>
);

/* Empty states: dashed takes on the property icons, so "nothing here yet" reads at a glance. */
const dashed = { ...line, strokeWidth: 1.75, strokeDasharray: "3 2.6" } as const;

export const EmptyTagsIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M3.5 12.2V5a1.5 1.5 0 0 1 1.5-1.5h7.2l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.4 6.4a1.5 1.5 0 0 1-2.1 0z" {...dashed} />
    <circle cx="8" cy="8" r="1.3" fill="currentColor" />
  </Svg>
);

export const EmptyFlagsIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M5 21V4" {...line} strokeWidth={1.75} />
    <path d="M5 4h11.5l-2.5 4.5 2.5 4.5H5" {...dashed} />
  </Svg>
);

export const EmptyDocIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M6.5 3h7.5l4.5 4.5V19.5A1.5 1.5 0 0 1 17 21H7a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 7 3z" {...dashed} />
    <path d="M9 12.5h6M9 16h4" {...line} strokeWidth={1.75} />
  </Svg>
);

export const EmptyVotesIcon = (props: IconProps) => (
  <Svg {...props}>
    <circle cx="12" cy="12" r="9" {...dashed} />
    <path d="m8.5 13.5 3.5-3.5 3.5 3.5" {...line} strokeWidth={1.9} />
  </Svg>
);

export const EmptyActivityIcon = (props: IconProps) => (
  <Svg {...props}>
    <circle cx="12" cy="12" r="9" {...dashed} />
    <path d="M12 7.5V12l3 2" {...line} strokeWidth={1.9} />
  </Svg>
);

export const EmptyCommentsIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5z" {...dashed} />
  </Svg>
);
