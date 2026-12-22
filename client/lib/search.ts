/** Number of single-letter edits between two words. */
function editDistance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

const words = (text: string) => text.toLowerCase().split(/[\s-]+/).filter(Boolean);

const isClose = (typed: string, word: string) =>
  typed.length >= 4 && editDistance(typed, word.slice(0, typed.length + 1)) <= (typed.length >= 7 ? 2 : 1);

/**
 * Find players by name. If nothing matches exactly, allow small spelling differences,
 * because Indian names are written several ways (Suryavanshi, Sooryavanshi).
 */
export function searchByName<T extends { name: string }>(players: T[], query: string): T[] {
  const typed = query.trim().toLowerCase();
  if (!typed) return players;

  const exact = players.filter(({ name }) => name.toLowerCase().includes(typed));
  if (exact.length > 0) return exact;

  return players.filter(({ name }) => {
    const parts = words(name);
    return words(typed).every((word) => parts.some((part) => part.startsWith(word) || isClose(word, part)));
  });
}
