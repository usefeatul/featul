export type MediaAlign = "left" | "center" | "right";

const MIN_WIDTH = 10;

/** Stored content can hold anything; these bring it back to what the blocks draw. */
export const asAlign = (value: unknown): MediaAlign => (value === "left" || value === "right" ? value : "center");
export const asWidth = (value: unknown) =>
	Math.min(100, Math.max(MIN_WIDTH, Number.parseInt(String(value), 10) || 100));

/** The HTML twin of MediaFrame's inline style, so published pages don't shift as the editor mounts. */
export const mediaStyle = (width: number, align: MediaAlign) =>
	`width:${width}%;margin-left:${align === "left" ? 0 : "auto"};margin-right:${align === "right" ? 0 : "auto"}`;
