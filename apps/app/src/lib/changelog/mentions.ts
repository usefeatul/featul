/** Stands for every request completed in the last seven days. */
export const WEEK_MENTION = "Completed this week";

export type Mention = { start: number; end: number; name: string };

/** Every "@name" written in the text. Where one name starts another, the longer wins. */
export function findMentions(text: string, names: string[]): Mention[] {
  const longestFirst = [...names].sort((a, b) => b.length - a.length);
  const mentions: Mention[] = [];
  const marks = /(?<=^|[\s(])@/g;

  for (let mark = marks.exec(text); mark; mark = marks.exec(text)) {
    const start = mark.index;
    const name = longestFirst.find((candidate) => {
      const end = start + 1 + candidate.length;
      return (
        candidate.length > 0 &&
        text.slice(start + 1, end).toLowerCase() === candidate.toLowerCase() &&
        !/^[\p{L}\p{N}]/u.test(text.slice(end))
      );
    });
    if (!name) continue;

    const end = start + 1 + name.length;
    mentions.push({ start, end, name });
    marks.lastIndex = end;
  }

  return mentions;
}

/**
 * Whether the "@" at `start` already names something in full and the caret has
 * moved on, so the menu should stay shut.
 */
export function isSettled(
  text: string,
  start: number,
  caret: number,
  names: string[],
) {
  const mention = findMentions(text, names).find(
    (item) => item.start === start,
  );
  if (!mention || caret === mention.end) return false;

  // "@Dark mode f" may still be on its way to "Dark mode for emails".
  const query = text.slice(start + 1, caret).toLowerCase();
  if (/\s$/.test(query)) return true;
  return !names.some(
    (name) =>
      name.length > mention.name.length && name.toLowerCase().startsWith(query),
  );
}

/** Puts "@name " in place of what was typed between `start` and `end`. */
export function writeMention(
  text: string,
  start: number,
  end: number,
  name: string,
) {
  const before = `${text.slice(0, start)}@${name} `;
  return {
    text: before + text.slice(end).replace(/^[^\S\n]+/, ""),
    caret: before.length,
  };
}
