import { useId, type SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

export function FilterIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden={props["aria-label"] ? undefined : true}
      {...props}
    >
      <path d="M5 5h14a.75.75 0 0 1 .55 1.26L13.75 12.5V18a.75.75 0 0 1-.41.67l-2 .75a.75.75 0 0 1-1.09-.67V12.5L4.45 6.26A.75.75 0 0 1 5 5Z" />
    </svg>
  );
}

export function LowTractionIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden={props["aria-label"] ? undefined : true}
      {...props}
    >
      <path d="M7.2 4.2A10.8 10.8 0 0 1 12 3c5.5 0 10 4 10 9a8.4 8.4 0 0 1-1.8 5.2l-13-13ZM3.8 7.2A8.3 8.3 0 0 0 2 12c0 1.9.6 3.6 1.7 5.1L2.5 21l4.4-1.1A11 11 0 0 0 12 21c1.8 0 3.4-.4 4.8-1.2l-13-12.6Z" />
      <path d="M2.3 2.3a1 1 0 0 1 1.4 0l18 18a1 1 0 0 1-1.4 1.4l-18-18a1 1 0 0 1 0-1.4Z" />
    </svg>
  );
}

export function LogoutIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      {...props}
    >
      <path d="M4 3h7a1 1 0 0 1 1 1v4H9v8h3v4a1 1 0 0 1-1 1H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
      <path d="M17.3 7.3a1 1 0 0 1 1.4 0l4 4a1 1 0 0 1 0 1.4l-4 4a1 1 0 0 1-1.4-1.4l2.3-2.3H11v-2h8.6l-2.3-2.3a1 1 0 0 1 0-1.4Z" />
    </svg>
  );
}


export function ShareIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden={props["aria-label"] ? undefined : true}
      {...props}
    >
      <path d="M11.3 2.7a1 1 0 0 1 1.4 0l3.6 3.6a1 1 0 0 1-.7 1.7H13v6a1 1 0 0 1-2 0V8H8.4a1 1 0 0 1-.7-1.7l3.6-3.6Z" />
      <path d="M4 13a3 3 0 0 1 3-3h2.5v4a2.5 2.5 0 0 0 5 0v-4H17a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-5Z" />
    </svg>
  );
}

/** Open in a new tab: a filled square with the arrow cut out, matching the filled chart icons. */
export function OpenExternalIcon({ size = 18, ...props }: IconProps) {
  const cut = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden={props["aria-label"] ? undefined : true}
      {...props}
    >
      <mask id={cut}>
        <rect width="24" height="24" fill="#fff" />
        <path
          d="M9.5 14.5 15 9M10.5 9H15v4.5"
          fill="none"
          stroke="#000"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </mask>
      <rect x="3" y="3" width="18" height="18" rx="5.5" mask={`url(#${cut})`} />
    </svg>
  );
}

const BOOK_PATH =
  "M21.5 5.134a1 1 0 0 1 .493 .748l.007 .118v13a1 1 0 0 1 -1.5 .866a8 8 0 0 0 -7.5 -.266v-15.174a10 10 0 0 1 8.5 .708m-10.5 -.707l.001 15.174a8 8 0 0 0 -7.234 .117l-.327 .18l-.103 .044l-.049 .016l-.11 .026l-.061 .01l-.117 .006h-.042l-.11 -.012l-.077 -.014l-.108 -.032l-.126 -.056l-.095 -.056l-.089 -.067l-.06 -.056l-.073 -.082l-.064 -.089l-.022 -.036l-.032 -.06l-.044 -.103l-.016 -.049l-.026 -.11l-.01 -.061l-.004 -.049l-.002 -13.068a1 1 0 0 1 .5 -.866a10 10 0 0 1 8.5 -.707";

/** "No collection": the filled book (the default collection icon) with a slash cut through it. */
export function NoCollectionIcon({ size = 18, ...props }: IconProps) {
  const cut = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden={props["aria-label"] ? undefined : true}
      {...props}
    >
      <mask id={cut}>
        <rect width="24" height="24" fill="#fff" />
        <path d="M3 3l18 18" stroke="#000" strokeWidth="5" strokeLinecap="round" />
      </mask>
      <path d={BOOK_PATH} mask={`url(#${cut})`} />
      <path d="M3 3l18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Git merge with solid nodes, to sit with the filled icon set. */
export function MergeFilledIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden={props["aria-label"] ? undefined : true}
      {...props}
    >
      <path
        d="M7 7.5v9M7 8.5c0 3.5 3 5 8 5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      <circle cx="7" cy="5.5" r="3" />
      <circle cx="7" cy="18.5" r="3" />
      <circle cx="17.5" cy="14" r="3" />
    </svg>
  );
}

/** Sidebar toggle: one solid rounded square (the same shape as the filled controls) with a short slot where the sidebar edge sits. Mirrored for the right side. */
export function SolidPanelIcon({
  size = 18,
  side = "left",
  ...props
}: IconProps & { side?: "left" | "right" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden={props["aria-label"] ? undefined : true}
      {...props}
    >
      <path
        fillRule="evenodd"
        transform={side === "right" ? "matrix(-1 0 0 1 24 0)" : undefined}
        d="M12 2c-.218 0 -.432 .002 -.642 .005l-.616 .017l-.299 .013l-.579 .034l-.553 .046c-4.785 .464 -6.732 2.411 -7.196 7.196l-.046 .553l-.034 .579c-.005 .098 -.01 .198 -.013 .299l-.017 .616l-.004 .318l-.001 .324c0 .218 .002 .432 .005 .642l.017 .616l.013 .299l.034 .579l.046 .553c.464 4.785 2.411 6.732 7.196 7.196l.553 .046l.579 .034c.098 .005 .198 .01 .299 .013l.616 .017l.642 .005l.642 -.005l.616 -.017l.299 -.013l.579 -.034l.553 -.046c4.785 -.464 6.732 -2.411 7.196 -7.196l.046 -.553l.034 -.579c.005 -.098 .01 -.198 .013 -.299l.017 -.616l.005 -.642l-.005 -.642l-.017 -.616l-.013 -.299l-.034 -.579l-.046 -.553c-.464 -4.785 -2.411 -6.732 -7.196 -7.196l-.553 -.046l-.579 -.034a28.058 28.058 0 0 0 -.299 -.013l-.616 -.017l-.318 -.004l-.324 -.001zM7.75 7.75a.85.85 0 0 1 1.7 0v8.5a.85.85 0 0 1-1.7 0Z"
      />
    </svg>
  );
}

/** Broken links: two solid chain links pulled apart, with break marks. */
export function BrokenLinkFilledIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden={props["aria-label"] ? undefined : true}
      {...props}
    >
      <g transform="rotate(-45 12 12)">
        <path
          fillRule="evenodd"
          d="M17.25 8h1.75a4 4 0 0 1 0 8h-1.75a4 4 0 0 1 0-8Zm.2 2.8h1.35a1.2 1.2 0 0 1 0 2.4h-1.35a1.2 1.2 0 0 1 0-2.4ZM5 8h1.75a4 4 0 0 1 0 8H5a4 4 0 0 1 0-8Zm.2 2.8h1.35a1.2 1.2 0 0 1 0 2.4H5.2a1.2 1.2 0 0 1 0-2.4Z"
        />
        <path d="M12 3.5v2M12 18.5v2" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Open as full page: two solid corner arrows. */
export function ExpandFilledIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden={props["aria-label"] ? undefined : true}
      {...props}
    >
      <path d="M13.5 3H20a1 1 0 0 1 1 1v6.5a.75.75 0 0 1-1.28.53l-6.75-6.75A.75.75 0 0 1 13.5 3Z" />
      <path d="M10.5 21H4a1 1 0 0 1-1-1v-6.5a.75.75 0 0 1 1.28-.53l6.75 6.75a.75.75 0 0 1-.53 1.28Z" />
      <path
        d="M18 6l-4.5 4.5M6 18l4.5-4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    </svg>
  );
}

/** A wand with a spark at its tip, filled to sit beside the other solid icons. */
export function WandFilledIcon({
  size = 18,
  ...props
}: SVGProps<SVGSVGElement> & { size?: number | string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden={props["aria-label"] ? undefined : true}
      {...props}
    >
      <path d="M2.3 12.3 10 4.6 11.4 6 3.7 13.7a1 1 0 0 1-1.4-1.4ZM12 .8l.8 2.4 2.4.8-2.4.8L12 7.2l-.8-2.4L8.8 4l2.4-.8Z" />
    </svg>
  );
}

/** Three solid lines of text, ranged left. */
export function AlignFilledIcon({
  size = 18,
  ...props
}: SVGProps<SVGSVGElement> & { size?: number | string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden={props["aria-label"] ? undefined : true}
      {...props}
    >
      <path d="M2 3h12v2H2zm0 4h8v2H2zm0 4h11v2H2z" />
    </svg>
  );
}

/** A letter cut out of a filled tile, for the languages of a text. */
export function LanguagesIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden={props["aria-label"] ? undefined : true}
      {...props}
    >
      <path
        fillRule="evenodd"
        d="M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm4.9 4.2-4 9.6h2.2l.7-1.9h4.4l.7 1.9h2.2l-4-9.6Zm1.1 2.8 1.4 3.4h-2.8Z"
      />
    </svg>
  );
}

/** The sidebar's request inbox: a filled tray. */
export function InboxTrayIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden={props["aria-label"] ? undefined : true}
      {...props}
    >
      <path fillRule="evenodd" d="M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm-1 10v5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5h-3.6a.5.5 0 0 0-.45.3 3.2 3.2 0 0 1-5.9 0 .5.5 0 0 0-.45-.3H5Z" />
    </svg>
  );
}

/** Shipped and waiting to be told: a filled megaphone. */
export function AnnounceIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden={props["aria-label"] ? undefined : true}
      {...props}
    >
      <path fillRule="evenodd" d="M19 3.5v15.9a1 1 0 0 1-1.45.9L11 17H7.5a.5.5 0 0 0-.5.5V20a1.5 1.5 0 0 1-1.5 1.5h-1A1.5 1.5 0 0 1 3 20v-4.4A3.5 3.5 0 0 1 2 13V9.5A3.5 3.5 0 0 1 5.5 6H11l6.55-3.4a1 1 0 0 1 1.45.9ZM21 9a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0v-2a1 1 0 0 1 1-1Z" />
    </svg>
  );
}

/** Waiting on a review: a circle, half filled. */
export function HalfCircleIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden={props["aria-label"] ? undefined : true}
      {...props}
    >
      <path fillRule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 3v14a7 7 0 0 0 0-14Z" />
    </svg>
  );
}

/** Being built: a circle, three quarters filled. */
export function PieCircleIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden={props["aria-label"] ? undefined : true}
      {...props}
    >
      <path fillRule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 3a7 7 0 1 0 7 7h-7V5Z" />
    </svg>
  );
}

/** Just came in: a filled circle with a plus. */
export function PlusCircleIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden={props["aria-label"] ? undefined : true}
      {...props}
    >
      <path fillRule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm-1 5v4H7v2h4v4h2v-4h4v-2h-4V7h-2Z" />
    </svg>
  );
}
