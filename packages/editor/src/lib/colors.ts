/** Notion's nine block colours. Their light and dark values are in styles/content.css. */
export const BLOCK_COLORS = [
	{ id: "gray", label: "Gray" },
	{ id: "brown", label: "Brown" },
	{ id: "orange", label: "Orange" },
	{ id: "yellow", label: "Yellow" },
	{ id: "green", label: "Green" },
	{ id: "blue", label: "Blue" },
	{ id: "purple", label: "Purple" },
	{ id: "pink", label: "Pink" },
	{ id: "red", label: "Red" },
] as const;

export type BlockColor = (typeof BLOCK_COLORS)[number]["id"];

const IDS = new Set<string>(BLOCK_COLORS.map((color) => color.id));

/** Stored content can hold anything; only the known names become attributes. */
export const asBlockColor = (value: unknown): BlockColor | null =>
	typeof value === "string" && IDS.has(value) ? (value as BlockColor) : null;

export const textColorValue = (color: BlockColor) => `var(--block-${color})`;
export const backgroundValue = (color: BlockColor) => `var(--block-${color}-bg)`;

/** A `data-*` colour attribute shared by callouts and table cells. */
export const colorAttribute = (name: string, attribute: string) => ({
	default: null as BlockColor | null,
	parseHTML: (element: HTMLElement) => asBlockColor(element.getAttribute(attribute)),
	renderHTML: (attributes: Record<string, unknown>) => {
		const color = asBlockColor(attributes[name]);
		return color ? { [attribute]: color } : {};
	},
});
