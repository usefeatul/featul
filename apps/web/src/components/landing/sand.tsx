import type { CSSProperties } from "react";

/**
 * The gritty sand background: a grain tile plus soft dune rings, stippled so the rings read
 * as grain too. Sits absolutely behind a `relative` parent's content, so give that content
 * `relative` as well.
 */
export function Sand({
  grain,
  dunes,
  tone,
  size = "100% 100%",
  position = "50% 50%",
}: {
  /** Picked by how light the colour underneath is. */
  grain?: "light" | "mid" | "dark";
  /** Name of a mask in /public/landing, without the `dunes-` prefix. */
  dunes?: string;
  /** Colour of the dune rings. */
  tone?: string;
  size?: string;
  position?: string;
}) {
  const mask = dunes ? `url(/landing/dunes-${dunes}.webp)` : undefined;
  const soft: CSSProperties = {
    backgroundColor: tone,
    maskImage: mask,
    maskSize: size,
    maskPosition: position,
    maskRepeat: "no-repeat",
  };

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
    >
      {mask ? (
        <>
          <div className="absolute inset-0 opacity-45" style={soft} />
          <div
            className="absolute inset-0"
            style={{
              backgroundColor: tone,
              maskImage: `${mask}, url(/landing/stipple.webp)`,
              maskSize: `${size}, 200px 200px`,
              maskPosition: `${position}, 0 0`,
              maskRepeat: "no-repeat, repeat",
              maskComposite: "intersect",
            }}
          />
        </>
      ) : null}
      {grain ? (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `url(/landing/grain-${grain}.webp)`,
            backgroundSize: "200px 200px",
          }}
        />
      ) : null}
    </div>
  );
}
