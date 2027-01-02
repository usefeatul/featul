import { useEffect, useState } from "react";

export type PostPart = { text: string; href?: string };

/** What X's own embed service says about a post: its words and who wrote them, no pictures or counts. */
export type PostText = {
	name: string;
	handle: string;
	userUrl: string;
	url: string;
	date: string;
	lang?: string;
	parts: PostPart[];
};

type Result = { status: "loading" } | { status: "ready"; post: PostText } | { status: "gone" } | { status: "failed" };

const webLink = (href: string | null) => (href && /^https?:\/\//i.test(href) ? href : undefined);

/** Reads the service's snippet as data. Its HTML is parsed, never put on the page. */
function readPost(data: { url?: string; author_name?: string; author_url?: string; html?: string }): PostText {
	const quote = new DOMParser().parseFromString(data.html ?? "", "text/html").querySelector("blockquote");
	const text = quote?.querySelector("p");
	const userUrl = webLink(data.author_url ?? null);
	const url = webLink(data.url ?? null);
	if (!quote || !text || !userUrl || !url) throw new Error("Unexpected answer from X");

	const parts: PostPart[] = [];
	const walk = (node: Node) => {
		for (const child of node.childNodes) {
			if (child.nodeName === "BR") parts.push({ text: "\n" });
			else if (child.nodeName === "A")
				parts.push({ text: child.textContent ?? "", href: webLink((child as Element).getAttribute("href")) });
			else if (child.nodeType === Node.TEXT_NODE) parts.push({ text: child.textContent ?? "" });
			else walk(child);
		}
	};
	walk(text);

	return {
		name: data.author_name || "X",
		handle: new URL(userUrl).pathname.slice(1),
		userUrl,
		url,
		// The snippet ends with a link to the post, worded as its date.
		date: [...quote.children].filter((child) => child.nodeName === "A").pop()?.textContent ?? "",
		lang: text.lang || undefined,
		parts,
	};
}

const loaded = new Map<string, PostText>();

async function fetchPost(id: string, signal: AbortSignal): Promise<Result> {
	const known = loaded.get(id);
	if (known) return { status: "ready", post: known };
	const query = new URLSearchParams({ url: `https://x.com/i/status/${id}`, omit_script: "1", dnt: "1" });
	const res = await fetch(`https://publish.x.com/oembed?${query}`, { signal });
	// Only these mean the post itself can't be shown; anything else is X having trouble.
	if (res.status === 403 || res.status === 404) return { status: "gone" };
	if (!res.ok) return { status: "failed" };
	const post = readPost(await res.json());
	loaded.set(id, post);
	return { status: "ready", post };
}

/** Loads a post's text from X's embed service. Pass null while it isn't needed. */
export function usePostText(id: string | null) {
	const [result, setResult] = useState<Result>({ status: "loading" });
	const [attempt, setAttempt] = useState(0);

	// biome-ignore lint/correctness/useExhaustiveDependencies: a new attempt asks again
	useEffect(() => {
		if (!id) return;
		const controller = new AbortController();
		setResult({ status: "loading" });
		fetchPost(id, controller.signal)
			.catch((): Result => ({ status: "failed" }))
			.then((next) => {
				if (!controller.signal.aborted) setResult(next);
			});
		return () => controller.abort();
	}, [id, attempt]);

	return { result, retry: () => setAttempt((count) => count + 1) };
}
