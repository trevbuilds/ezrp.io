/**
 * Reads a go-live date out of the words people use for one, so "before the end
 * of October 2027" in the notes sets the plan's dates instead of only being
 * quoted beside them. Returns null unless a day is stated or plainly meant.
 */

const MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];
const MONTH = MONTHS.map((m) => `${m.slice(0, 3)}(?:${m.slice(3)})?`).join("|");
const monthOf = (word: string) => MONTHS.findIndex((m) => m.startsWith(word.slice(0, 3)));

const iso = (y: number, m: number, d: number): string | null => {
  const day = new Date(y, m, d);
  if (day.getFullYear() !== y || day.getMonth() !== m || day.getDate() !== d) return null;
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
};

export function statedDate(text: string): string | null {
  const t = text.toLowerCase();
  const plain = /\b(20\d\d)-(\d\d)-(\d\d)\b/.exec(t);
  if (plain) return iso(Number(plain[1]), Number(plain[2]) - 1, Number(plain[3]));
  // Day first, as written in Australia.
  const slashed = /\b(\d{1,2})\/(\d{1,2})\/(20\d\d)\b/.exec(t);
  if (slashed) return iso(Number(slashed[3]), Number(slashed[2]) - 1, Number(slashed[1]));
  const dayFirst = new RegExp(
    `\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTH})\\b\\.?,?\\s+(20\\d\\d)\\b`,
  ).exec(t);
  if (dayFirst) return iso(Number(dayFirst[3]), monthOf(dayFirst[2]!), Number(dayFirst[1]));
  const monthFirst = new RegExp(
    `\\b(${MONTH})\\b\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(20\\d\\d)\\b`,
  ).exec(t);
  if (monthFirst) return iso(Number(monthFirst[3]), monthOf(monthFirst[1]!), Number(monthFirst[2]));
  const endOf = new RegExp(`\\bend\\s+(?:of\\s+)?(${MONTH})\\b\\.?,?\\s+(20\\d\\d)\\b`).exec(t);
  if (endOf) {
    const y = Number(endOf[2]);
    const m = monthOf(endOf[1]!);
    return iso(y, m, new Date(y, m + 1, 0).getDate());
  }
  return null;
}
