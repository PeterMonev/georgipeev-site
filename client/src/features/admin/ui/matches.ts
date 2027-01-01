/** Whether every word that was typed is somewhere in the texts, in any order. */
export function matches(query: string, ...texts: (string | null)[]): boolean {
  const text = texts.join(" ").toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
}
