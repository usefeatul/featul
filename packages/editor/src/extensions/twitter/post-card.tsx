import { cn } from "@featul/ui/lib/utils";
import { enrichTweet, getMediaUrl, useTweet } from "react-tweet";
import { XIcon } from "../../components/ui/glyphs";
import { blockRowClass } from "../../components/ui/row";

const cardClass = "flex gap-3 rounded-[0.25rem] bg-[#F1F1EF] p-4 text-left dark:bg-[#252525]";
const mutedClass = "text-[#787774] dark:text-[#9B9B9B]";
const barClass = "block h-2.5 rounded-[3px] bg-[#37352F]/[0.08] dark:bg-white/[0.07]";

const count = (value: number, one: string, many: string) =>
	`${new Intl.NumberFormat("en-US", { notation: "compact" }).format(value)} ${value === 1 ? one : many}`;

function postDate(iso: string) {
	const date = new Date(iso);
	const thisYear = date.getFullYear() === new Date().getFullYear();
	return new Intl.DateTimeFormat("en-US", {
		month: "short",
		day: "numeric",
		...(thisYear ? {} : { year: "numeric" }),
	}).format(date);
}

/** A post on X as a flat card in the callout grey. */
export function PostCard({ id, url }: { id: string; url: string }) {
	const { data, error, isLoading } = useTweet(id);

	if (isLoading) {
		return (
			<div aria-label="Loading post" className={cn(cardClass, "animate-pulse")} role="status">
				<span className="size-7 shrink-0 rounded-[50%]! bg-[#37352F]/[0.08] dark:bg-white/[0.07]" />
				<span className="flex flex-1 flex-col gap-2.5 pt-1">
					<span className={cn(barClass, "w-2/5")} />
					<span className={cn(barClass, "w-full")} />
					<span className={cn(barClass, "w-3/4")} />
					<span className={cn(barClass, "w-1/4")} />
				</span>
			</div>
		);
	}

	if (error || !data) {
		return (
			<div className={blockRowClass} data-block-row="">
				<XIcon className="shrink-0" size={14} />
				<span className="flex-1">This post was deleted or is private.</span>
				<a className="text-inherit underline underline-offset-2" href={url} rel="noopener noreferrer" target="_blank">
					Open link
				</a>
			</div>
		);
	}

	const post = enrichTweet(data);
	const media = post.mediaDetails ?? [];
	const linkClass = "text-[#337EA9] no-underline hover:underline dark:text-[#5E9FD8]";

	return (
		<article className={cardClass}>
			<a className="shrink-0" href={post.user.url} rel="noopener noreferrer" tabIndex={-1} target="_blank">
				<img alt="" className="size-7 rounded-[50%]! object-cover" src={post.user.profile_image_url_https} />
			</a>
			<div className="min-w-0 flex-1 text-[15px] leading-[23px] text-[#37352F] dark:text-[#D4D4D4]">
				<p className={cn("m-0 flex flex-wrap gap-x-1.5 pr-14 text-sm leading-5", mutedClass)}>
					<a
						className="font-semibold text-[#37352F] no-underline hover:underline dark:text-[#E6E6E6]"
						href={post.user.url}
						rel="noopener noreferrer"
						target="_blank"
					>
						{post.user.name}
					</a>
					<span>@{post.user.screen_name}</span>
					<span aria-hidden="true">·</span>
					<a className="text-inherit no-underline hover:underline" href={post.url} rel="noopener noreferrer" target="_blank">
						{postDate(post.created_at)}
					</a>
				</p>
				<p className="m-0 mt-1 whitespace-pre-wrap wrap-break-word" lang={post.lang}>
					{post.entities.map((entity, index) =>
						entity.type === "media" ? null : entity.type === "text" ? (
							// The API sends text with HTML entities already escaped.
							// biome-ignore lint/suspicious/noArrayIndexKey: a post's parts never reorder
							<span key={index}>{decode(entity.text)}</span>
						) : (
							// biome-ignore lint/suspicious/noArrayIndexKey: a post's parts never reorder
							<a className={linkClass} href={entity.href} key={index} rel="noopener noreferrer nofollow" target="_blank">
								{decode(entity.text)}
							</a>
						),
					)}
				</p>
				{media.length > 0 ? (
					<a
						className={cn("mt-2.5 grid gap-1 overflow-hidden rounded-[0.25rem]", media.length > 1 && "grid-cols-2")}
						href={post.url}
						rel="noopener noreferrer"
						target="_blank"
					>
						{media.map((item) => (
							<img
								alt={("ext_alt_text" in item && item.ext_alt_text) || (item.type === "photo" ? "Photo in the post" : "Video in the post")}
								className={cn("w-full object-cover", media.length > 1 ? "aspect-square" : "max-h-96")}
								key={item.media_url_https}
								src={getMediaUrl(item, "small")}
							/>
						))}
					</a>
				) : null}
				<p className={cn("m-0 mt-2 flex gap-3.5 text-[13px] leading-5", mutedClass)}>
					<span>{count(post.favorite_count, "like", "likes")}</span>
					<span>{count(post.conversation_count, "reply", "replies")}</span>
				</p>
			</div>
		</article>
	);
}

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };
const decode = (text: string) => text.replace(/&(?:amp|lt|gt|quot|#39);/g, (entity) => ENTITIES[entity] ?? entity);
