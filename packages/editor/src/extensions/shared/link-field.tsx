import { cn } from "@featul/ui/lib/utils";
import type { ComponentType } from "react";
import { useEffect, useRef, useState } from "react";
import { EnterIcon, type GlyphProps } from "../../components/ui/glyphs";
import { blockButtonClass, blockRowClass } from "../../components/ui/row";

type LinkFieldProps = {
	icon: ComponentType<GlyphProps>;
	/** Icon colour once the link looks right. */
	validIconClass: string;
	label: string;
	placeholder: string;
	error: string;
	initialUrl?: string;
	normalize: (url: string) => string | null;
	onSubmit: (url: string) => void;
	onRemove: () => void;
};

/** A new video or post: the row is the field. Enter embeds, Escape or Backspace on an empty row removes it. */
export function LinkField({
	icon: Icon,
	validIconClass,
	label,
	placeholder,
	error,
	initialUrl = "",
	normalize,
	onSubmit,
	onRemove,
}: LinkFieldProps) {
	const [url, setUrl] = useState(initialUrl);
	const [failed, setFailed] = useState(false);
	const input = useRef<HTMLInputElement>(null);
	const valid = normalize(url) !== null;

	// The editor takes the focus back as it inserts the block, so this waits a frame.
	useEffect(() => {
		const frame = requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
		return () => cancelAnimationFrame(frame);
	}, []);

	const submit = (value = url) => {
		const link = normalize(value);
		if (link) onSubmit(link);
		else if (value.trim()) setFailed(true);
	};

	return (
		<div>
			<div
				className={cn(
					blockRowClass,
					"cursor-text pr-2 ring-1 ring-inset ring-transparent focus-within:ring-[#2383E2]",
					failed && "ring-[#E16259] focus-within:ring-[#E16259]",
				)}
				data-block-row=""
				onClick={() => input.current?.focus()}
			>
				<Icon className={cn("shrink-0", valid && validIconClass)} size={18} />
				<input
					aria-invalid={failed || undefined}
					aria-label={label}
					className="h-[46px] min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-[#37352F] outline-none placeholder:text-[#A5A29A] dark:text-[#D4D4D4] dark:placeholder:text-[#6B6B6B]"
					onChange={(event) => {
						setUrl(event.target.value);
						setFailed(false);
					}}
					onKeyDown={(event) => {
						if (event.key === "Enter") {
							event.preventDefault();
							submit();
						} else if (!url && (event.key === "Escape" || event.key === "Backspace")) {
							event.preventDefault();
							event.stopPropagation();
							onRemove();
						}
					}}
					placeholder={placeholder}
					ref={input}
					spellCheck={false}
					type="text"
					value={url}
				/>
				{valid ? (
					<button className={cn(blockButtonClass, "h-7 shrink-0 px-2.5 text-[13px]")} onClick={() => submit()} type="button">
						Embed
						<EnterIcon className="opacity-70" size={12} />
					</button>
				) : null}
			</div>
			{failed ? <p className="m-0 mt-1.5 px-0.5 text-xs text-[#D44C47] dark:text-[#E16259]">{error}</p> : null}
		</div>
	);
}
