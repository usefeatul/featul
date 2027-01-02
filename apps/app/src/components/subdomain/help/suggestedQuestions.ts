/** Verbs help articles open with, so "Set up a custom domain" can be asked as "How do I…?". */
const VERBS = new Set(
  (
    "add allow approve archive ask assign automate block brand build change choose close collect configure connect copy create " +
    "customize customise delete disable edit embed enable export filter find fix get hide import install invite link " +
    "manage merge migrate move open organize organise pick pin post prioritize prioritise publish remove rename reply " +
    "reset restore run save schedule see send set share show start stop subscribe switch sync track translate turn " +
    "undo unpublish update upgrade upload use verify view write"
  ).split(" "),
);

const plain = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** An article title as the question it answers, or null when it doesn't read as one. */
function asQuestion(title: string): string | null {
  const text = title.trim();
  if (text.endsWith("?")) return text;
  const how = /^how to\s+(.+)$/i.exec(text);
  const action = how?.[1] ?? (VERBS.has(text.split(/\s+/)[0]?.toLowerCase() ?? "") ? text : null);
  if (!action) return null;
  return `How do I ${action.charAt(0).toLowerCase()}${action.slice(1).replace(/\byour\b/g, "my")}?`;
}

/**
 * Questions to offer under Ask AI, made from the articles that match, so each one has an article
 * to answer from. The search itself is left out.
 */
export function suggestedQuestions(titles: string[], query: string, max = 2): string[] {
  const seen = new Set([plain(query)]);
  const questions: string[] = [];
  for (const title of titles) {
    const question = asQuestion(title);
    if (!question || seen.has(plain(question))) continue;
    seen.add(plain(question));
    questions.push(question);
    if (questions.length === max) break;
  }
  return questions;
}
