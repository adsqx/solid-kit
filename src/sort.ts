type SortKey = string | number | null | undefined;
const blank = (key: SortKey) => key == null || key !== key;
let collator: Intl.Collator | undefined, written: string | undefined;
// Words go in the order of the language of the page; a `lang` that is no language leaves it to the browser.
function order() {
  const lang = typeof document === "undefined" ? "" : document.documentElement.lang, how = { numeric: true };
  if (collator && lang === written) return collator;
  written = lang;
  try { return collator = new Intl.Collator(lang || undefined, how); } catch { return collator = new Intl.Collator(undefined, how); }
}

/** Stable sort shared by all hosts. Read each key once, even when it is a
 * tracked property. Empty values stay at the end in both directions. */
export function sortRows<T>(rows: readonly T[], read: (row: T) => SortKey, down = false): T[] {
  const way = down ? -1 : 1, words = order();
  return rows.map(row => ({ row, key: read(row) })).sort(({ key: a }, { key: b }) => {
    if (blank(a) || blank(b)) return Number(blank(a)) - Number(blank(b));
    if (typeof a === "number" && typeof b === "number") return way * (a - b);
    return way * words.compare(String(a), String(b));
  }).map(item => item.row);
}
