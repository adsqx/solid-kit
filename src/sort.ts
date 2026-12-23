type SortKey = string | number | null | undefined;
const blank = (key: SortKey) => key == null || key !== key;
let collator: Intl.Collator | undefined;

/** Stable sort shared by all hosts. Read each key once, even when it is a
 * tracked property. Empty values stay at the end in both directions. */
export function sortRows<T>(rows: readonly T[], read: (row: T) => SortKey, down = false): T[] {
  const way = down ? -1 : 1;
  return rows.map(row => ({ row, key: read(row) })).sort(({ key: a }, { key: b }) => {
    if (blank(a) || blank(b)) return Number(blank(a)) - Number(blank(b));
    if (typeof a === "number" && typeof b === "number") return way * (a - b);
    collator ??= new Intl.Collator(undefined, { numeric: true });
    return way * collator.compare(String(a), String(b));
  }).map(item => item.row);
}
