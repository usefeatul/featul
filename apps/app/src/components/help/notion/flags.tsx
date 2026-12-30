import type { ReactNode } from "react";
import { cn } from "@featul/ui/lib/utils";

/** Stripes across (top to bottom) or down (left to right). Repeating a colour widens it. */
function stripes(colors: string[], down = false) {
  const size = (down ? 16 : 12) / colors.length;
  return colors.map((color, i) => (
    <rect
      key={i}
      x={down ? i * size : 0}
      y={down ? 0 : i * size}
      width={down ? size + 0.05 : 16}
      height={down ? 12 : size + 0.05}
      fill={color}
    />
  ));
}

const star = (cx: number, cy: number, r: number, fill: string) => (
  <path
    fill={fill}
    d={`M${cx} ${cy - r}l${r * 0.225} ${r * 0.69}h${r * 0.726}l${-r * 0.588} ${r * 0.427}l${r * 0.225} ${r * 0.69}l${-r * 0.588} ${-r * 0.427}l${-r * 0.588} ${r * 0.427}l${r * 0.225} ${-r * 0.69}l${-r * 0.588} ${-r * 0.427}h${r * 0.726}z`}
  />
);

/* Drawn small and simply: at 16 by 12 only the shapes that tell them apart show. */
const FLAGS: Record<string, ReactNode> = {
  en: (
    <>
      {stripes(["#B22234", "#fff", "#B22234", "#fff", "#B22234", "#fff", "#B22234"])}
      <rect width="7.5" height="6.9" fill="#3C3B6E" />
    </>
  ),
  fr: stripes(["#1F4AA8", "#fff", "#E1323F"], true),
  de: stripes(["#1c1c1c", "#D00", "#FFCE00"]),
  es: stripes(["#C60B1E", "#FFC400", "#FFC400", "#C60B1E"]),
  pt: (
    <>
      {stripes(["#046A38", "#046A38", "#DA291C", "#DA291C", "#DA291C"], true)}
      <circle cx="6.4" cy="6" r="2.3" fill="#FFE900" />
    </>
  ),
  it: stripes(["#009246", "#fff", "#CE2B37"], true),
  nl: stripes(["#AE1C28", "#fff", "#21468B"]),
  pl: stripes(["#fff", "#DC143C"]),
  sv: (
    <>
      <rect width="16" height="12" fill="#006AA7" />
      <path fill="#FECC00" d="M4.5 0h2.4v12H4.5zM0 4.8h16v2.4H0z" />
    </>
  ),
  tr: (
    <>
      <rect width="16" height="12" fill="#E30A17" />
      <circle cx="6" cy="6" r="3" fill="#fff" />
      <circle cx="7" cy="6" r="2.4" fill="#E30A17" />
      {star(10.6, 6, 1.7, "#fff")}
    </>
  ),
  ru: stripes(["#fff", "#0039A6", "#D52B1E"]),
  uk: stripes(["#0057B7", "#FFD700"]),
  ar: (
    <>
      <rect width="16" height="12" fill="#1B7A43" />
      <path fill="#fff" d="M3.5 7.8h9v1h-9zM4.5 3.6h7v2.2h-7z" />
    </>
  ),
  he: (
    <>
      <rect width="16" height="12" fill="#fff" />
      <path fill="#0038B8" d="M0 1.4h16v1.7H0zM0 8.9h16v1.7H0z" />
      <path fill="none" stroke="#0038B8" strokeWidth="0.7" d="M8 3.9l1.8 3.1H6.2zM8 8.1L6.2 5h3.6z" />
    </>
  ),
  hi: (
    <>
      {stripes(["#FF9933", "#fff", "#138808"])}
      <circle cx="8" cy="6" r="1.4" fill="#000080" />
    </>
  ),
  ja: (
    <>
      <rect width="16" height="12" fill="#fff" />
      <circle cx="8" cy="6" r="3.3" fill="#BC002D" />
    </>
  ),
  ko: (
    <>
      <rect width="16" height="12" fill="#fff" />
      <path fill="#CD2E3A" d="M4.8 6a3.2 3.2 0 0 1 6.4 0z" />
      <path fill="#0047A0" d="M4.8 6a3.2 3.2 0 0 0 6.4 0z" />
    </>
  ),
  zh: (
    <>
      <rect width="16" height="12" fill="#DE2910" />
      {star(4.2, 4.2, 2.6, "#FFDE00")}
    </>
  ),
  id: stripes(["#CE1126", "#fff"]),
  vi: (
    <>
      <rect width="16" height="12" fill="#DA251D" />
      {star(8, 6, 3.6, "#FFFF00")}
    </>
  ),
};

export function LanguageFlag({ locale, className }: { locale: string; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 12"
      className={cn("h-3 w-4 shrink-0 overflow-hidden", className)}
      style={{ borderRadius: 2 }}
    >
      {FLAGS[locale] ?? <rect width="16" height="12" fill="currentColor" opacity="0.3" />}
    </svg>
  );
}
