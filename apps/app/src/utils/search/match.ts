export type Searchable = {
  label: string;
  /** Where the entry lives, e.g. "Settings › Domain". */
  section?: string;
  /** Extra words that should find the entry. */
  keywords?: string;
};

function words(value: string) {
  return value.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

/** Lower is better; null means no match. */
function score(entry: Searchable, query: string): number | null {
  const label = entry.label.toLowerCase();
  if (label.startsWith(query)) return 0;
  if (words(label).some((word) => word.startsWith(query))) return 1;
  // One letter only matches the start of a word, or nearly everything would match.
  if (query.length < 2) return null;
  if (label.includes(query)) return 2;
  if (words(entry.keywords ?? "").some((word) => word.startsWith(query))) return 3;

  const section = (entry.section ?? "").toLowerCase();
  if (words(section).some((word) => word.startsWith(query))) return 4;

  // Several words, spread over the section, label and keywords: "help feed".
  const haystack = words(`${section} ${label} ${entry.keywords ?? ""}`);
  const tokens = words(query);
  if (
    tokens.length > 1 &&
    tokens.every((token) => haystack.some((word) => word.startsWith(token)))
  ) {
    return 5;
  }
  return null;
}

/** Entries matching the query, best first. Ties keep their original order. */
export function matchEntries<T extends Searchable>(
  entries: T[],
  query: string,
  limit: number,
): T[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];

  return entries
    .flatMap((entry) => {
      const rank = score(entry, normalized);
      return rank === null ? [] : [{ entry, rank }];
    })
    .sort((a, b) => a.rank - b.rank)
    .slice(0, limit)
    .map(({ entry }) => entry);
}
