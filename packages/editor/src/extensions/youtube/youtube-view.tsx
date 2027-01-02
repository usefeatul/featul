import type { NodeViewProps } from "@tiptap/core";
import { cn } from "@featul/ui/lib/utils";
import { useState } from "react";
import { MediaFrame } from "../../components/blocks/media-frame";
import { EditorNodeViewWrapper } from "../../components/shared/node-view-wrapper";
import { CopyIcon, TrashIcon, WidthIcon, YouTubeIcon } from "../../components/ui/glyphs";
import { MenuItem, MenuSeparator } from "../../components/ui/menu";
import { deleteBlock, duplicateBlock } from "../../lib/blocks";
import { LinkField } from "../shared/link-field";
import { asAlign, asWidth } from "../shared/media";
import { replaceNode } from "../shared/replace-node";
import { extractYouTubeVideoId, normalizeYouTubeUrl } from "./youtube-utils";

/** A 16:9 box that holds the player's place with a soft shimmer until it loads. */
function Player({ videoId, start }: { videoId: string; start: number }) {
	const [loaded, setLoaded] = useState(false);
	return (
		<div className="relative" data-youtube-video="" style={{ margin: 0 }}>
			<iframe
				allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
				allowFullScreen
				onLoad={() => setLoaded(true)}
				src={`https://www.youtube.com/embed/${videoId}${start > 0 ? `?start=${start}` : ""}`}
				title="YouTube video player"
			/>
			<div
				className={cn(
					"pointer-events-none absolute inset-0 flex items-center justify-center rounded-[0.125rem] bg-[#F1F1EF] text-[#C7C6C4] transition-opacity duration-300 dark:bg-[#252525] dark:text-[#4A4A4A]",
					loaded ? "opacity-0" : "animate-pulse",
				)}
			>
				<YouTubeIcon size={44} />
			</div>
		</div>
	);
}

export const YouTubeVideoView = ({ node, editor, getPos, updateAttributes }: NodeViewProps) => {
	const src = typeof node.attrs.src === "string" ? node.attrs.src : "";
	const videoId = extractYouTubeVideoId(src);
	if (!videoId) return <EditorNodeViewWrapper>{null}</EditorNodeViewWrapper>;

	const at = (run: (pos: number) => void) => () => {
		const pos = getPos();
		if (typeof pos === "number") run(pos);
	};
	const width = asWidth(node.attrs.size);

	return (
		<EditorNodeViewWrapper className="my-3" data-drag-handle>
			<MediaFrame
				align={asAlign(node.attrs.align)}
				caption={node.attrs.caption ?? ""}
				editable={editor.isEditable}
				menu={
					<>
						{width < 100 ? (
							<MenuItem icon={WidthIcon} onSelect={() => updateAttributes({ size: "100" })}>
								Full width
							</MenuItem>
						) : null}
						<MenuItem icon={CopyIcon} onSelect={at((pos) => duplicateBlock(editor, pos))}>
							Duplicate
						</MenuItem>
						<MenuSeparator />
						<MenuItem danger icon={TrashIcon} onSelect={at((pos) => deleteBlock(editor, pos))}>
							Delete
						</MenuItem>
					</>
				}
				onChange={({ width: next, ...attrs }) =>
					updateAttributes(next === undefined ? attrs : { ...attrs, size: String(next) })
				}
				open={{ href: `https://www.youtube.com/watch?v=${videoId}`, label: "Open on YouTube" }}
				width={width}
			>
				<Player key={videoId} start={Number(node.attrs.start) || 0} videoId={videoId} />
			</MediaFrame>
		</EditorNodeViewWrapper>
	);
};

export const YouTubeUploadView = (props: NodeViewProps) => {
	const src = typeof props.node.attrs.src === "string" ? props.node.attrs.src : "";

	// A link typed in but never embedded still plays for readers.
	if (!props.editor.isEditable) {
		const videoId = extractYouTubeVideoId(src);
		return (
			<EditorNodeViewWrapper className={videoId ? "my-3" : "hidden"}>
				{videoId ? <Player start={0} videoId={videoId} /> : null}
			</EditorNodeViewWrapper>
		);
	}

	return (
		<EditorNodeViewWrapper>
			<LinkField
				error="That isn't a YouTube link. Try youtube.com or youtu.be."
				icon={YouTubeIcon}
				initialUrl={src}
				label="YouTube link"
				normalize={normalizeYouTubeUrl}
				onRemove={() => replaceNode(props)}
				onSubmit={(url) => replaceNode(props, { type: "youtube", attrs: { src: url } })}
				placeholder="Paste a YouTube link…"
				validIconClass="text-[#FF3B30]"
			/>
		</EditorNodeViewWrapper>
	);
};
