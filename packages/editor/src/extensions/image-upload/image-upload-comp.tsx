import { LoaderIcon } from "@featul/ui/icons/loader";
import { cn } from "@featul/ui/lib/utils";
import { useEffect, useId, useRef, useState } from "react";
import { ImageIcon } from "../../components/ui/glyphs";
import { fieldClass, menuSurfaceClass } from "../../components/ui/menu";
import { blockButtonClass, blockRowClass } from "../../components/ui/row";
import { getSafeImageSrc } from "../../lib/safe-url";
import type { MediaItem } from "../../types";
import { useDropZone, useUploader } from "./hooks";

export type ImageUploadCompProps = {
	initialFile?: File;
	onUpload: (url: string) => void;
	onRemove: () => void;
	upload: (file: File) => Promise<string>;
	onError?: (error: Error) => void;
	/** Pictures used lately, offered under Recent. */
	fetchMedia?: () => Promise<MediaItem[]>;
	/** The whole block is selected in the page. */
	selected?: boolean;
};

const TABS = [
	{ id: "recent", label: "Recent" },
	{ id: "upload", label: "Upload" },
	{ id: "link", label: "Link" },
] as const;

type Tab = (typeof TABS)[number]["id"];

const thumbClass = "m-0! h-7 w-10 shrink-0 rounded-[0.1875rem]! object-cover object-top";

/** The recent pictures: null while they load, empty when there are none or they can't be read. */
const useRecentMedia = (fetchMedia?: () => Promise<MediaItem[]>) => {
	const [media, setMedia] = useState<MediaItem[] | null>(fetchMedia ? null : []);

	useEffect(() => {
		if (!fetchMedia) return;
		let gone = false;
		fetchMedia().then(
			(items) => {
				if (!gone) setMedia(items.filter((item) => item.type === "image" && getSafeImageSrc(item.url)));
			},
			// Uploading and linking still work without them.
			() => {
				if (!gone) setMedia([]);
			},
		);
		return () => {
			gone = true;
		};
	}, [fetchMedia]);

	/** A picture that no longer loads is left out. */
	const drop = (id: string) => setMedia((items) => items?.filter((item) => item.id !== id) ?? null);

	return [media, drop] as const;
};

/** An empty image: a grey row that opens a picker, like Notion's for covers. */
export const ImageUploadComp = ({
	initialFile,
	onUpload,
	onRemove,
	upload,
	onError,
	fetchMedia,
	selected,
}: ImageUploadCompProps) => {
	const [open, setOpen] = useState(false);
	const [picked, setPicked] = useState<Tab>("recent");
	const [link, setLink] = useState("");
	const [problem, setProblem] = useState<string | null>(null);
	const [checking, setChecking] = useState(false);
	const [sending, setSending] = useState<{ name: string; preview: string } | null>(null);
	const [recent, dropRecent] = useRecentMedia(fetchMedia);
	const root = useRef<HTMLDivElement>(null);
	const row = useRef<HTMLButtonElement>(null);
	const file = useRef<HTMLInputElement>(null);
	const started = useRef(false);
	const panelId = useId();

	const { loading, uploadImage } = useUploader({ onUpload, upload, onError });
	const send = (next: File) => {
		setSending({ name: next.name, preview: URL.createObjectURL(next) });
		void uploadImage(next);
	};
	const { draggedInside, ...dropZone } = useDropZone({
		uploader: (next) => {
			if (!loading) send(next);
		},
	});

	useEffect(() => {
		if (!sending) return;
		return () => URL.revokeObjectURL(sending.preview);
	}, [sending]);

	// A dropped or pasted file starts on its own, once.
	// biome-ignore lint/correctness/useExhaustiveDependencies: only the file starts it
	useEffect(() => {
		if (!initialFile || started.current) return;
		started.current = true;
		send(initialFile);
	}, [initialFile]);

	// Clicking anywhere else folds the block back into its row.
	useEffect(() => {
		if (!open) return;
		const onPress = (event: PointerEvent) => {
			if (!root.current?.contains(event.target as Node)) setOpen(false);
		};
		// The caret can still be in the text, and Escape must not also close a side peek around the page.
		const onKey = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			event.preventDefault();
			event.stopPropagation();
			setOpen(false);
			row.current?.focus();
		};
		document.addEventListener("pointerdown", onPress);
		window.addEventListener("keydown", onKey, true);
		return () => {
			document.removeEventListener("pointerdown", onPress);
			window.removeEventListener("keydown", onKey, true);
		};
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

	const tabs = TABS.filter(({ id }) => id !== "recent" || recent === null || recent.length > 0);
	const tab = draggedInside || !tabs.some(({ id }) => id === picked) ? "upload" : picked;
	const showPanel = (open || draggedInside) && !loading;

	return (
		<div
			{...dropZone}
			ref={root}
		>
			<button
				aria-controls={showPanel ? panelId : undefined}
				aria-expanded={showPanel}
				className={cn(
					blockRowClass,
					"cursor-pointer border-0 outline-none transition-colors hover:bg-[#EFEEEB] focus-visible:ring-1 focus-visible:ring-[#2383E2] dark:hover:bg-[#2C2C2C]",
					(showPanel || selected) && "bg-[#EFEEEB] dark:bg-[#2C2C2C]",
					loading && "cursor-default",
				)}
				data-block-row=""
				disabled={loading}
				onClick={() => setOpen(!open)}
				onKeyDown={(event) => {
					if (event.key !== "Backspace" && event.key !== "Delete") return;
					event.preventDefault();
					onRemove();
				}}
				ref={row}
				type="button"
			>
				{loading ? (
					<LoaderIcon className="size-4.5 shrink-0 animate-spin" />
				) : (
					<ImageIcon className="shrink-0" size={18} />
				)}
				<span className="min-w-0 flex-1 truncate">
					{loading ? `Uploading ${sending?.name ?? "image"}…` : "Add an image"}
				</span>
				{loading && sending ? <img alt="" className={thumbClass} src={sending.preview} /> : null}
				{!loading && !showPanel && recent?.length ? (
					<span className="flex shrink-0 gap-1">
						{recent.slice(0, 3).map((item) => (
							<img
								alt=""
								className={thumbClass}
								draggable={false}
								key={item.id}
								onError={() => dropRecent(item.id)}
								src={item.url}
							/>
						))}
					</span>
				) : null}
			</button>

			{showPanel ? (
				<div className={cn(menuSurfaceClass, "mt-1.5 rounded-[6px]! text-sm")} id={panelId}>
					<div
						aria-label="Add an image"
						className="flex gap-4 border-b border-[#37352F]/[0.09] px-3.5 dark:border-white/[0.09]"
						role="tablist"
					>
						{tabs.map(({ id, label }) => (
							<button
								aria-selected={tab === id}
								className={cn(
									"-mb-px cursor-pointer border-0 border-b-2 border-solid bg-transparent px-0 py-2 text-sm outline-none focus-visible:text-[#2383E2]",
									tab === id
										? "border-[#37352F] font-medium text-[#37352F] dark:border-[#E6E6E6] dark:text-[#E6E6E6]"
										: "border-transparent text-[#787774] hover:text-[#37352F] dark:text-[#9B9B9B] dark:hover:text-[#D4D4D4]",
								)}
								key={id}
								onClick={() => {
									setPicked(id);
									setProblem(null);
								}}
								role="tab"
								type="button"
							>
								{label}
							</button>
						))}
					</div>

					<div role="tabpanel">
						{tab === "recent" ? (
							<div className="grid max-h-[17.5rem] grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-3 overflow-y-auto p-3.5">
								{recent === null
									? ["a", "b", "c"].map((key) => (
											<div
												className="aspect-[5/3] animate-pulse rounded-[0.25rem] bg-[#37352F]/[0.06] dark:bg-white/[0.055]"
												key={key}
											/>
										))
									: recent.map((item) => (
											<button
												className="group/tile flex min-w-0 cursor-pointer flex-col gap-1.5 border-0 bg-transparent p-0 text-left outline-none"
												key={item.id}
												onClick={() => onUpload(item.url)}
												type="button"
											>
												<img
													alt=""
													className="m-0! aspect-[5/3] w-full rounded-[0.25rem]! bg-[#37352F]/[0.04] object-cover object-top ring-1 ring-[#37352F]/[0.09] group-hover/tile:ring-2 group-hover/tile:ring-[#2383E2] group-focus-visible/tile:ring-2 group-focus-visible/tile:ring-[#2383E2] dark:bg-white/[0.05] dark:ring-white/[0.09]"
													draggable={false}
													loading="lazy"
													onError={() => dropRecent(item.id)}
													src={item.url}
												/>
												<span className="w-full truncate text-xs text-[#787774] group-hover/tile:text-[#37352F] dark:text-[#9B9B9B] dark:group-hover/tile:text-[#E6E6E6]">
													{item.name}
												</span>
											</button>
										))}
							</div>
						) : tab === "upload" ? (
							<div className="p-3.5">
								<div
									className={cn(
										"flex h-36 flex-col items-center justify-center gap-2.5 rounded-[0.25rem] bg-[#37352F]/[0.03] transition-colors dark:bg-white/[0.035]",
										draggedInside && "pointer-events-none bg-[#2383E2]/[0.1] dark:bg-[#2383E2]/[0.18]",
									)}
								>
									{draggedInside ? (
										<span className="flex items-center gap-2.5 font-medium text-[#2383E2] dark:text-[#8EC5F8]">
											<ImageIcon size={18} />
											Drop to upload
										</span>
									) : (
										<>
											<button
												className={cn(blockButtonClass, "h-8 border-0 px-3")}
												onClick={() => file.current?.click()}
												type="button"
											>
												Upload file
											</button>
											<span className="text-xs text-[#787774] dark:text-[#9B9B9B]">or drop it here, up to 5 MB</span>
										</>
									)}
								</div>
							</div>
						) : (
							<div className="flex flex-col gap-2.5 p-3.5">
								<div className="flex gap-2">
									<input
										aria-invalid={problem ? true : undefined}
										aria-label="Image link"
										// biome-ignore lint/a11y/noAutofocus: the tab was just opened to do this
										autoFocus
										className={cn(
											fieldClass,
											"h-8 min-w-0 flex-1 px-2.5",
											problem && "ring-[#E16259] focus:ring-[#E16259] dark:focus:ring-[#E16259]",
										)}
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
										className={cn(blockButtonClass, "h-8 shrink-0 border-0 px-3")}
										disabled={!link.trim() || checking}
										onClick={embed}
										type="button"
									>
										{checking ? <LoaderIcon className="size-4 animate-spin" /> : "Add image"}
									</button>
								</div>
								<p
									className={cn(
										"m-0 text-xs",
										problem ? "text-[#D44C47] dark:text-[#E16259]" : "text-[#787774] dark:text-[#9B9B9B]",
									)}
								>
									{problem ?? "Works with any image on the web."}
								</p>
							</div>
						)}
					</div>
				</div>
			) : null}

			<input
				accept="image/*"
				aria-label="Upload image"
				hidden
				onChange={(event) => {
					const chosen = event.target.files?.[0];
					event.target.value = "";
					if (chosen) send(chosen);
				}}
				ref={file}
				type="file"
			/>
		</div>
	);
};
