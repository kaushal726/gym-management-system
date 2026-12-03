/* Groups a list by the first letter of a name, A to Z, for a contacts-style list with a letter bar to jump through it. */

/** Names that don't start with A to Z (a digit, or a name typed in Hindi) go under this mark, after Z. */
export const OTHER_LETTER = "#";
export const INDEX_LETTERS: readonly string[] = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ", OTHER_LETTER];

export interface LetterGroup<T> {
  letter: string;
  items: T[];
}

/** "Ravi" → "R", "élan" → "E", "9 Fit" or a Hindi name → "#". */
export function firstLetter(name: string): string {
  const first = name.trim().normalize("NFD").charAt(0).toUpperCase();
  return first >= "A" && first <= "Z" ? first : OTHER_LETTER;
}

const byName = new Intl.Collator("en", { sensitivity: "base", numeric: true });

/** The items sorted by name and split by first letter, in A to Z order with "#" last. Empty letters are left out. */
export function groupByLetter<T>(items: readonly T[], nameOf: (item: T) => string): LetterGroup<T>[] {
  const groups = new Map<string, T[]>();
  for (const item of [...items].sort((a, b) => byName.compare(nameOf(a).trim(), nameOf(b).trim()))) {
    const letter = firstLetter(nameOf(item));
    const list = groups.get(letter) ?? [];
    list.push(item);
    groups.set(letter, list);
  }
  return INDEX_LETTERS.filter((l) => groups.has(l)).map((letter) => ({ letter, items: groups.get(letter)! }));
}

/** The letter to jump to when `wanted` has no names: the next one that has, else the last one before it. */
export function nearestLetter(wanted: string, available: ReadonlySet<string>): string | null {
  const at = INDEX_LETTERS.indexOf(wanted);
  if (at < 0) return null;
  const after = INDEX_LETTERS.slice(at).find((l) => available.has(l));
  return after ?? [...INDEX_LETTERS.slice(0, at)].reverse().find((l) => available.has(l)) ?? null;
}
