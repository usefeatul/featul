import { NodeViewWrapper, type NodeViewWrapperProps } from "@tiptap/react";
import { cn } from "@featul/ui/lib/utils";
import type { ReactNode } from "react";

interface EditorNodeViewWrapperProps extends NodeViewWrapperProps {
    children: ReactNode;
    className?: string;
}

/** Typography styles text inside blocks; controls and cards inside one opt out of it. */
export const EditorNodeViewWrapper = ({
    children,
    className,
    ...props
}: EditorNodeViewWrapperProps) => {
    return (
        <NodeViewWrapper className={cn("not-prose my-2", className)} contentEditable={false} {...props}>
            {children}
        </NodeViewWrapper>
    );
};
