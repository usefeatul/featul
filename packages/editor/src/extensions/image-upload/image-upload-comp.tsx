import { LoaderIcon } from "@featul/ui/icons/loader";
import { cn } from "@featul/ui/lib/utils";
import { useEffect, useRef, useState } from "react";
import { ImageIcon } from "../../components/ui/glyphs";
import { fieldClass } from "../../components/ui/menu";
import { blockButtonClass, blockRowClass } from "../../components/ui/row";
import { getSafeImageSrc } from "../../lib/safe-url";
import { useDropZone, useUploader } from "./hooks";

export type ImageUploadCompProps = {
	initialFile?: File;
	onUpload: (url: string) => void;
	onRemove: () => void;
	upload: (file: File) => Promise<string>;
	onError?: (error: Error) => void;
};

const TABS = [
	{ id: "upload", label: "Upload" },
	{ id: "link", label: "Embed link" },
] as const;

/** An empty image: a grey row that opens in place into Upload and Embed link. */
export const ImageUploadComp = ({ initialFile, onUpload, onRemove, upload, onError }: ImageUploadCompProps) => {
	const [open, setOpen] = useState(false);
	const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("upload");
	const [link, setLink] = useState("");
	const [problem, setProblem] = useState<string | null>(null);
	const [checking, setChecking] = useState(false);
	const root = useRef<HTMLDivElement>(null);
	const file = useRef<HTMLInputElement>(null);
	const started = useRef(false);

	const { loading, uploadImage } = useUploader({ onUpload, upload, onError });
	const { draggedInside, ...dropZone } = useDropZone({ uploader: uploadImage });

	// A dropped or pasted file starts on its own, once.
	useEffect(() => {
		if (!initialFile || started.current) return;
		started.current = true;
		void uploadImage(initialFile);
	}, [initialFile, uploadImage]);

	// Clicking anywhere else folds the block back into its row.
	useEffect(() => {
		if (!open) return;
		const onPress = (event: PointerEvent) => {
			if (!root.current?.contains(event.target as Node)) setOpen(false);
		};
		document.addEventListener("pointerdown", onPress);
		return () => document.removeEventListener("pointerdown", onPress);
	}, [open]);

	const embed = () => {
		const src = getSafeImageSrc(link);
		if (!src) {
			setProblem("Paste a full https:// link to an image.");
			return;
		}
		setChecking(true);
		const image = new Image();
		image.onload = () => {
			setChecking(false);
			onUpload(src);
		};
		image.onerror = () => {
			setChecking(false);
			setProblem("That link didn't load an image.");
		};
		image.src = src;
	};

	if (!open || loading || draggedInside) {
		return (
			<div {...dropZone} ref={root}>
				<button
					className={cn(
						blockRowClass,
						"cursor-pointer border-0 outline-none transition-colors hover:bg-[#EFEEEB] focus-visible:ring-1 focus-visible:ring-[#2383E2] dark:hover:bg-[#2C2C2C]",
						draggedInside &&
							"bg-[#2383E2]/[0.1] text-[#2383E2] ring-1 ring-inset ring-[#2383E2]/60 hover:bg-[#2383E2]/[0.1] dark:bg-[#2383E2]/[0.14] dark:text-[#8EC5F8] [&_*]:pointer-events-none",
						loading && "cursor-default",
					)}
					data-block-row=""
					disabled={loading}
					onClick={() => setOpen(true)}
					onKeyDown={(event) => {
						if (event.key !== "Backspace" && event.key !== "Delete") return;
						event.preventDefault();
						onRemove();
					}}
					type="button"
				>
					{loading ? (
						<LoaderIcon className="size-4.5 shrink-0 animate-spin" />
					) : (
						<ImageIcon className="shrink-0" size={18} />
					)}
					{loading ? "Uploading…" : draggedInside ? "Drop to upload" : "Add an image"}
				</button>
			</div>
		);
	}

	return (
		<div
			{...dropZone}
			className="rounded-[0.25rem] bg-[#F7F6F3] text-sm ring-1 ring-inset ring-[#37352F]/[0.09] dark:bg-[#202020] dark:ring-white/[0.09]"
			onKeyDown={(event) => {
				if (event.key !== "Escape") return;
				event.stopPropagation();
				setOpen(false);
			}}
			ref={root}
		>
			<div
				aria-label="Add an image"
				data-block-row=""
				className="flex gap-1 border-b border-[#37352F]/[0.09] px-2 dark:border-white/[0.09]"
				role="tablist"
			>
				{TABS.map(({ id, label }) => (
					<button
						aria-selected={tab === id}
						className={cn(
							"-mb-px cursor-pointer border-0 border-b-2 border-solid bg-transparent px-1.5 py-2 text-sm outline-none focus-visible:text-[#2383E2]",
							tab === id
								? "border-[#37352F] text-[#37352F] dark:border-[#E6E6E6] dark:text-[#E6E6E6]"
								: "border-transparent text-[#787774] hover:text-[#37352F] dark:text-[#9B9B9B] dark:hover:text-[#D4D4D4]",
						)}
						key={id}
						onClick={() => {
							setTab(id);
							setProblem(null);
						}}
						role="tab"
						type="button"
					>
						{label}
					</button>
				))}
			</div>
			<div className="flex flex-col gap-2.5 p-3.5 text-center" role="tabpanel">
				{tab === "upload" ? (
					<button
						// biome-ignore lint/a11y/noAutofocus: the block was just opened to do this
						autoFocus
						className={cn(blockButtonClass, "h-8 w-full border-0")}
						onClick={() => file.current?.click()}
						type="button"
					>
						Upload file
					</button>
				) : (
					<>
						<input
							aria-invalid={problem ? true : undefined}
							aria-label="Image link"
							// biome-ignore lint/a11y/noAutofocus: the tab was just opened to do this
							autoFocus
							className={cn(fieldClass, "h-8 px-2.5", problem && "ring-[#E16259] focus:ring-[#E16259] dark:focus:ring-[#E16259]")}
							onChange={(event) => {
								setLink(event.target.value);
								setProblem(null);
							}}
							onKeyDown={(event) => {
								if (event.key !== "Enter") return;
								event.preventDefault();
								if (link.trim() && !checking) embed();
							}}
							placeholder="Paste the image link…"
							value={link}
						/>
						<button
							className={cn(blockButtonClass, "h-8 w-full border-0")}
							disabled={!link.trim() || checking}
							onClick={embed}
							type="button"
						>
							{checking ? <LoaderIcon className="size-4 animate-spin" /> : "Embed image"}
						</button>
					</>
				)}
				<p className={cn("m-0 text-xs", problem ? "text-[#D44C47] dark:text-[#E16259]" : "text-[#787774] dark:text-[#7F7F7F]")}>
					{problem ?? (tab === "upload" ? "The maximum size per file is 5 MB." : "Works with any image on the web.")}
				</p>
			</div>
			<input
				accept="image/*"
				aria-label="Upload image"
				hidden
				onChange={(event) => {
					const picked = event.target.files?.[0];
					event.target.value = "";
					if (picked) void uploadImage(picked);
				}}
				ref={file}
				type="file"
			/>
		</div>
	);
};
