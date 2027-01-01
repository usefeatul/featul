/** Pure, so the dashboard can match words the same way search does. */

// Words that carry no topic, so a question like "how do I export" ranks on "export".
const STOPWORDS = new Set(
  (
    "a an and are as at be but by can cant could did do does dont for from get got had has have " +
    "how i if im in into is it its ive me my no not of on or our please should so some still " +
    "that the their them then there these they this to too use using was way we what when where " +
    "which who why will with would you your yours hi hello help thanks thank anyone just want need"
  ).split(" "),
);

/** Distinct topic words from free text, letters and digits only so they are safe in a tsquery. */
export function helpQueryTerms(text: string, max = 12): string[] {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const terms: string[] = [];
  for (const word of words) {
    if (word.length < 2 || STOPWORDS.has(word) || terms.includes(word)) continue;
    terms.push(word);
    if (terms.length >= max) break;
  }
  return terms;
}
