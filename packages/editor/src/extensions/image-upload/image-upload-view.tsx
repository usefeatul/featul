import type { NodeViewProps } from "@tiptap/core";
import { useCallback } from "react";
import { EditorNodeViewWrapper } from "../../components/shared/node-view-wrapper";
import { blockRowClass } from "../../components/ui/row";
import { replaceNode } from "../shared/replace-node";
import { pendingUploads } from "./image-upload";
import { ImageUploadComp } from "./image-upload-comp";

export const ImageUploadView = ({ getPos, editor, node, extension, selected }: NodeViewProps) => {
  // Set when the block came from a dropped or pasted file.
  const fileId = node.attrs.fileId as string | null;
  const options = extension.storage.options;

  const onUpload = useCallback(
    (src: string) => {
      if (fileId) pendingUploads.delete(fileId);
      replaceNode({ editor, getPos }, { type: "figure", attrs: { src, alt: "", caption: "" } });
    },
    [getPos, editor, fileId]
  );

  const onRemove = useCallback(() => {
    if (fileId) pendingUploads.delete(fileId);
    replaceNode({ editor, getPos });
  }, [getPos, editor, fileId]);

  // An image that was never added is nothing to a reader.
  if (!editor.isEditable) {
    return <EditorNodeViewWrapper className="hidden">{null}</EditorNodeViewWrapper>;
  }

  return (
    <EditorNodeViewWrapper>
      {options.upload ? (
        <ImageUploadComp
          fetchMedia={options.fetchMedia}
          initialFile={fileId ? pendingUploads.get(fileId) : undefined}
          onError={options.onError}
          onRemove={onRemove}
          onUpload={onUpload}
          selected={selected}
          upload={options.upload}
        />
      ) : (
        <p className={blockRowClass} data-block-row="">Images can't be added here.</p>
      )}
    </EditorNodeViewWrapper>
  );
};
