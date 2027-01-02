import React from "react";
import { cn } from "@featul/ui/lib/utils";

/**
 * A small flag for each help language, drawn simply enough to read at 18 by 13. A language
 * spoken in many countries takes the flag most readers expect for it.
 */
const FLAGS: Record<string, React.ReactNode> = {
  en: (
    <>
      <rect width="18" height="13" fill="#24408E" />
      <path d="M0 0l18 13M18 0L0 13" stroke="#fff" strokeWidth="2.6" />
      <path d="M0 0l18 13M18 0L0 13" stroke="#D52B3A" strokeWidth="1" />
      <path d="M9 0v13M0 6.5h18" stroke="#fff" strokeWidth="4" />
      <path d="M9 0v13M0 6.5h18" stroke="#D52B3A" strokeWidth="2.2" />
    </>
  ),
  fr: <Bands vertical colors={["#2B4FA3", "#fff", "#E0393E"]} />,
  de: <Bands colors={["#1F1F1F", "#D8262C", "#F4C20D"]} />,
  es: (
    <>
      <rect width="18" height="13" fill="#C8202F" />
      <rect y="3.3" width="18" height="6.4" fill="#F6C416" />
    </>
  ),
  pt: (
    <>
      <rect width="18" height="13" fill="#D52B1E" />
      <rect width="7" height="13" fill="#1F7A3A" />
      <circle cx="7" cy="6.5" r="2.4" fill="#F6C416" />
    </>
  ),
  it: <Bands vertical colors={["#1B8C4A", "#fff", "#D0313D"]} />,
  nl: <Bands colors={["#C4233A", "#fff", "#24448E"]} />,
  pl: <Bands colors={["#fff", "#D4213D"]} />,
  sv: (
    <>
      <rect width="18" height="13" fill="#1F5AA6" />
      <path d="M6.5 0v13M0 6.5h18" stroke="#F6C416" strokeWidth="2.4" />
    </>
  ),
  tr: (
    <>
      <rect width="18" height="13" fill="#E0202F" />
      <circle cx="7" cy="6.5" r="3.2" fill="#fff" />
      <circle cx="7.9" cy="6.5" r="2.6" fill="#E0202F" />
      <circle cx="11.6" cy="6.5" r="1.1" fill="#fff" />
    </>
  ),
  ru: <Bands colors={["#fff", "#1F4FA3", "#D52B2B"]} />,
  uk: <Bands colors={["#2A62B8", "#F6C416"]} />,
  ar: (
    <>
      <rect width="18" height="13" fill="#1F7A3A" />
      <path d="M5 5.5h8M5 8h8" stroke="#fff" strokeWidth="1" strokeLinecap="round" />
    </>
  ),
  he: (
    <>
      <rect width="18" height="13" fill="#fff" />
      <rect y="1.6" width="18" height="1.6" fill="#1F4FA3" />
      <rect y="9.8" width="18" height="1.6" fill="#1F4FA3" />
      <path d="M9 4.4l1.9 3.3H7.1zM9 8.6L7.1 5.3h3.8z" fill="none" stroke="#1F4FA3" strokeWidth="0.7" />
    </>
  ),
  hi: (
    <>
      <Bands colors={["#F39A2B", "#fff", "#1E8A3F"]} />
      <circle cx="9" cy="6.5" r="1.3" fill="none" stroke="#1F3A8A" strokeWidth="0.7" />
    </>
  ),
  ja: (
    <>
      <rect width="18" height="13" fill="#fff" />
      <circle cx="9" cy="6.5" r="3.3" fill="#D52B3A" />
    </>
  ),
  ko: (
    <>
      <rect width="18" height="13" fill="#fff" />
      <path d="M6 6.5a3 3 0 016 0z" fill="#D52B3A" />
      <path d="M6 6.5a3 3 0 006 0z" fill="#1F4FA3" />
      <path d="M2.4 3l1.6-1.2M2.6 10l1.4 1.1M14 1.8l1.6 1.2M14 11.1l1.5-1.1" stroke="#1F1F1F" strokeWidth="0.9" strokeLinecap="round" />
    </>
  ),
  zh: (
    <>
      <rect width="18" height="13" fill="#DE2910" />
      <path d="M4.5 2.2l.8 2.3h2.4l-2 1.4.8 2.3-2-1.4-2 1.4.8-2.3-2-1.4h2.4z" fill="#FFDE00" />
    </>
  ),
  id: <Bands colors={["#D52B2B", "#fff"]} />,
  vi: (
    <>
      <rect width="18" height="13" fill="#DA251D" />
      <path d="M9 3l.9 2.7h2.8l-2.3 1.7.9 2.7L9 8.4l-2.3 1.7.9-2.7-2.3-1.7h2.8z" fill="#FFCD00" />
    </>
  ),
};

function Bands({ colors, vertical = false }: { colors: string[]; vertical?: boolean }) {
  const size = (vertical ? 18 : 13) / colors.length;
  return (
    <>
      {colors.map((color, i) =>
        vertical ? (
          <rect key={i} x={i * size} width={size + 0.01} height="13" fill={color} />
        ) : (
          <rect key={i} y={i * size} width="18" height={size + 0.01} fill={color} />
        ),
      )}
    </>
  );
}

export function HelpFlag({ locale, className }: { locale: string; className?: string }) {
  const id = React.useId();
  const flag = FLAGS[locale];
  if (!flag) return null;
  return (
    <svg viewBox="0 0 18 13" aria-hidden className={cn("h-[13px] w-[18px] shrink-0", className)}>
      <clipPath id={id}>
        <rect width="18" height="13" rx="2.5" />
      </clipPath>
      <g clipPath={`url(#${id})`}>{flag}</g>
      {/* A hairline keeps white flags off a white menu. */}
      <rect x="0.25" y="0.25" width="17.5" height="12.5" rx="2.3" fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="0.5" />
    </svg>
  );
}
