import type { NodeViewProps } from "@tiptap/core";
import { useState } from "react";
import { BarLink, BarMenu, BlockBar } from "../../components/blocks/media-frame";
import { EditorNodeViewWrapper } from "../../components/shared/node-view-wrapper";
import { CopyIcon, MoreIcon, TrashIcon, XIcon } from "../../components/ui/glyphs";
import { MenuItem, MenuSeparator } from "../../components/ui/menu";
import { deleteBlock, duplicateBlock } from "../../lib/blocks";
import { LinkField } from "../shared/link-field";
import { replaceNode } from "../shared/replace-node";
import { PostCard } from "./post-card";
import { extractTweetId, normalizeTwitterUrl } from "./twitter-utils";

const srcOf = ({ node }: Pick<NodeViewProps, "node">) => (typeof node.attrs.src === "string" ? node.attrs.src : "");

export const TwitterView = ({ node, editor, getPos }: NodeViewProps) => {
	const [menuOpen, setMenuOpen] = useState(false);
	const url = srcOf({ node });
	const id = extractTweetId(url);
	if (!id) return <EditorNodeViewWrapper>{null}</EditorNodeViewWrapper>;

	const at = (run: (pos: number) => void) => () => {
		const pos = getPos();
		if (typeof pos === "number") run(pos);
	};

	return (
		<EditorNodeViewWrapper data-drag-handle>
			<div className="group/media relative">
				<PostCard id={id} url={url} />
				{editor.isEditable ? (
					<BlockBar open={menuOpen}>
						<BarLink href={url} icon={XIcon} label="Open on X" />
						<BarMenu icon={MoreIcon} label="More" onOpenChange={setMenuOpen}>
							<MenuItem icon={CopyIcon} onSelect={at((pos) => duplicateBlock(editor, pos))}>
								Duplicate
							</MenuItem>
							<MenuSeparator />
							<MenuItem danger icon={TrashIcon} onSelect={at((pos) => deleteBlock(editor, pos))}>
								Delete
							</MenuItem>
						</BarMenu>
					</BlockBar>
				) : null}
			</div>
		</EditorNodeViewWrapper>
	);
};

export const TwitterUploadView = (props: NodeViewProps) => {
	const url = srcOf(props);

	// A link typed in but never embedded still shows for readers.
	if (!props.editor.isEditable) {
		const id = extractTweetId(url);
		return (
			<EditorNodeViewWrapper className={id ? undefined : "hidden"}>
				{id ? <PostCard id={id} url={url} /> : null}
			</EditorNodeViewWrapper>
		);
	}

	return (
		<EditorNodeViewWrapper>
			<LinkField
				error="That isn't a link to a post. Try x.com/name/status/…"
				icon={XIcon}
				initialUrl={url}
				label="Link to a post on X"
				normalize={normalizeTwitterUrl}
				onRemove={() => replaceNode(props)}
				onSubmit={(src) => replaceNode(props, { type: "twitter", attrs: { src } })}
				placeholder="Paste a link to a post on X…"
				validIconClass="text-[#37352F] dark:text-[#E6E6E6]"
			/>
		</EditorNodeViewWrapper>
	);
};
