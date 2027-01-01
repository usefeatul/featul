import { headers } from "next/headers";
import SuperJSON from "superjson";
import { app } from "@featul/api/elysia";
import { apiKeysKey, helpGithubStatusKey, helpImportStatusKey } from "./keys";

/**
 * Calls the app's own API from a server render, in the same process and as the
 * person viewing the page (their cookies go along), and reads the reply the way
 * the browser's client does. Null when the call fails: the page then loads it
 * in the browser as before.
 */
async function callApi<T>(path: string): Promise<T | null> {
  try {
    const cookie = (await headers()).get("cookie") ?? "";
    const res = await app.handle(new Request(`http://localhost/api/${path}`, { headers: { cookie } }));
    if (!res.ok) return null;
    const text = await res.text();
    return (res.headers.get("x-is-superjson") === "true" ? SuperJSON.parse(text) : JSON.parse(text)) as T;
  } catch {
    return null;
  }
}

type SeedEntry = { queryKey: readonly unknown[]; data: unknown };

/**
 * The lists a settings section loads on its own, for the window on a refresh:
 * Help Center's drafting status and GitHub link, Developers' API keys. Keys and
 * shapes match the sections' own queries.
 */
export async function loadSettingsSectionExtras(slug: string, section: string): Promise<SeedEntry[]> {
  // The API reads each query value as SuperJSON, like the browser client sends it.
  const q = `slug=${encodeURIComponent(SuperJSON.stringify(slug))}`;
  if (section === "help") {
    const [status, github] = await Promise.all([
      callApi<unknown>(`help/importStatus?${q}`),
      callApi<unknown>(`help/githubStatus?${q}`),
    ]);
    return [
      ...(status ? [{ queryKey: helpImportStatusKey(slug), data: status }] : []),
      ...(github ? [{ queryKey: helpGithubStatusKey(slug), data: github }] : []),
    ];
  }
  if (section === "developers") {
    const data = await callApi<{ keys?: unknown[] }>(`apiKey/list?${q}`);
    return data && Array.isArray(data.keys) ? [{ queryKey: apiKeysKey(slug), data: data.keys }] : [];
  }
  return [];
}
