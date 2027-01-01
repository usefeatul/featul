import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@featul/ui/components/tooltip";
import type * as React from "react";

/**
 * Names an icon-only editor button on hover. It sits above the bubble menu, which floats high.
 * Pass `off` to skip it when the button already shows its name.
 */
export function EditorTip({
	label,
	off,
	children,
}: {
	label: string;
	off?: boolean;
	children: React.ReactElement;
}) {
	if (off) return children;
	return (
		<Tooltip>
			<TooltipTrigger asChild>{children}</TooltipTrigger>
			<TooltipContent className="z-[140] px-2 py-1.5 text-xs font-medium" side="top" sideOffset={8}>
				{label}
			</TooltipContent>
		</Tooltip>
	);
}
