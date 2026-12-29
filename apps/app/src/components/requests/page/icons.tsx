import type { SVGProps } from "react";

/** The property and section icons from the Paper mock, drawn in the current colour. */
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
    <circle cx="12" cy="12" r="8" {...line} />
    <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
  </Svg>
);

export const VotesPropIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="m6 15 6-6 6 6" {...line} strokeWidth={2.2} />
  </Svg>
);

export const BoardPropIcon = (props: IconProps) => (
  <Svg {...props}>
    <circle cx="12" cy="12" r="8" {...line} />
    <path d="m9 12 2 2 4-4" {...line} />
  </Svg>
);

export const TagsPropIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M5 6h14M5 12h14M5 18h9" {...line} />
  </Svg>
);

export const PersonPropIcon = (props: IconProps) => (
  <Svg {...props}>
    <circle cx="12" cy="8" r="4" {...line} />
    <path d="M4 21a8 8 0 0 1 16 0" {...line} />
  </Svg>
);

export const CalendarPropIcon = (props: IconProps) => (
  <Svg {...props}>
    <rect x="4" y="5" width="16" height="15" rx="2" {...line} />
    <path d="M4 10h16M9 3v4M15 3v4" {...line} />
  </Svg>
);

export const LinkPropIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" {...line} />
  </Svg>
);

export const MergePropIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M7 4v6a4 4 0 0 0 4 4h6M7 20v-6M14 11l3 3-3 3" {...line} />
  </Svg>
);

export const EyePropIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" {...line} />
    <circle cx="12" cy="12" r="2.5" {...line} />
  </Svg>
);

export const FlagPropIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M5 21V4M5 4h11l-2 4 2 4H5" {...line} />
  </Svg>
);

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

export const DocPropIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M7 3h7l4 4v14H7z" {...line} strokeWidth={1.8} />
    <path d="M10 12h5M10 16h5" {...line} strokeWidth={1.8} />
  </Svg>
);

export const CommentPropIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M5 5h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-4 3v-3H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" {...line} strokeWidth={1.8} />
  </Svg>
);

export const StarPropIcon = ({ filled, ...props }: IconProps & { filled?: boolean }) => (
  <Svg {...props}>
    <path
      d="m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.4l-4.8 2.5.9-5.4-3.9-3.8 5.4-.8z"
      {...line}
      strokeWidth={1.8}
      fill={filled ? "currentColor" : "none"}
    />
  </Svg>
);

export const ClosePeekIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="m6 17 5-5-5-5M13 17l5-5-5-5" {...line} strokeWidth={1.8} />
  </Svg>
);

export const ExpandIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" {...line} strokeWidth={1.8} />
  </Svg>
);

export const SidePeekIcon = (props: IconProps) => (
  <Svg {...props}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" {...line} strokeWidth={1.8} />
    <path d="M14 5v14" {...line} strokeWidth={1.8} />
  </Svg>
);

export const UpIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="m18 15-6-6-6 6" {...line} strokeWidth={1.8} />
  </Svg>
);

export const DownIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="m6 9 6 6 6-6" {...line} strokeWidth={1.8} />
  </Svg>
);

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
