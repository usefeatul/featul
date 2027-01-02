import { Youtube as TiptapYoutube } from "@tiptap/extension-youtube";
import type { DOMOutputSpec } from "@tiptap/pm/model";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { asAlign, asWidth, mediaStyle } from "../shared/media";
import { YouTubeVideoView } from "./youtube-view";

/** Attributes live on the wrapper, which is the parent of the iframe the node is parsed from. */
const wrapperAttribute = (name: string, fallback: string) => ({
	default: fallback,
	parseHTML: (element: HTMLElement) => element.closest("[data-youtube-video]")?.getAttribute(name) ?? fallback,
	renderHTML: () => ({}),
});

/** Videos take the same width, alignment and caption as images. `size` is a percentage. */
export const Youtube = TiptapYoutube.extend({
	addAttributes() {
		return {
			...this.parent?.(),
			size: wrapperAttribute("data-size", "100"),
			align: wrapperAttribute("data-align", "center"),
			caption: wrapperAttribute("data-caption", ""),
		};
	},

	renderHTML(props) {
		const { size, align, caption } = props.node.attrs;
		const spec = this.parent?.(props) as unknown as [string, Record<string, unknown>, DOMOutputSpec];
		const width = asWidth(size);
		const side = asAlign(align);
		return [
			spec[0],
			{ ...spec[1], "data-size": String(width), "data-align": side, ...(caption ? { "data-caption": caption } : {}), style: mediaStyle(width, side) },
			spec[2],
			...(caption ? [["p", { class: "featul-media-caption" }, caption]] : []),
		] as unknown as DOMOutputSpec;
	},

	addNodeView() {
		return ReactNodeViewRenderer(YouTubeVideoView);
	},
});
