/**
 * Compares a title with the charts. The mechanic of a hit may be used, its
 * name may not, also not with a different number or emoji at the end.
 */
const words = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    // Creators put notes such as [UPDATE] in front of the name.
    .replace(/\[[^\]]*\]|\([^)]*\)/g, " ")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const bare = (s: string) => words(s).replace(/\b(?:the|a|an|der|die|das|new|update|v?\d+|two|2nd|official|beta|alpha)\b/g, "").replace(/\s+/g, "");

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

/** The chart title this one is too close to, or null. */
export function tooClose(title: string, charts: string[]): string | null {
  const mine = bare(title);
  if (mine.length < 4) return null;
  for (const name of charts) {
    const theirs = bare(name);
    if (theirs.length < 4) continue;
    if (mine === theirs || distance(mine, theirs) <= Math.floor(Math.max(mine.length, theirs.length) * 0.2)) return name;
    // A whole multi-word name inside a longer title.
    if (words(name).split(" ").length > 1 && theirs.length >= 8 && mine.includes(theirs)) return name;
  }
  return null;
}
