// Rows, keys and selection of Tree, the same in all three frameworks. Only open branches become rows, in one flat list.
export type TreeItem = { id: string; label: string; children?: readonly TreeItem[] | undefined; disabled?: boolean | undefined };
export type TreeRow<T extends TreeItem = TreeItem> = { item: T; level: number; parent: string | undefined; position: number; size: number; /** Undefined: nothing to open. */ open: boolean | undefined };

export function treeRows<T extends TreeItem>(items: readonly T[], open: ReadonlySet<string>) {
  const rows: TreeRow<T>[] = [];
  const walk = (list: readonly T[], level: number, parent: string | undefined) => list.forEach((item, index) => {
    const unfolded = item.children?.length ? open.has(item.id) : undefined;
    rows.push({ item, level, parent, position: index + 1, size: list.length, open: unfolded });
    if (unfolded) walk(item.children as readonly T[], level + 1, item.id);
  });
  walk(items, 1, undefined);
  return rows;
}

export type TreeMove = { to?: number; open?: readonly string[]; close?: string; choose?: boolean; activate?: boolean };
/** What a key asks for on the row at `at`. */
export function treeKey(rows: readonly TreeRow[], at: number, key: string, rtl: boolean): TreeMove | undefined {
  const row = rows[at];
  if (!row) return undefined;
  if (key === "ArrowDown") return { to: Math.min(rows.length - 1, at + 1) };
  if (key === "ArrowUp") return { to: Math.max(0, at - 1) };
  if (key === "Home") return { to: 0 };
  if (key === "End") return { to: rows.length - 1 };
  if (key === (rtl ? "ArrowLeft" : "ArrowRight")) return row.open === false ? { open: [row.item.id] } : row.open ? { to: at + 1 } : {};
  if (key === (rtl ? "ArrowRight" : "ArrowLeft")) return row.open ? { close: row.item.id } : row.parent === undefined ? {} : { to: rows.findIndex(other => other.item.id === row.parent) };
  if (key === "Enter") return { choose: true, activate: true };
  if (key === " ") return { choose: true };
  if (key === "*") return { open: rows.filter(other => other.parent === row.parent && other.open === false).map(other => other.item.id) };
  return undefined;
}
/** The next row whose label begins with what was typed. */
export function typeAhead(rows: readonly TreeRow[], at: number, typed: string) {
  const plain = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase();
  // One letter again and again goes through the names that begin with it.
  const same = [...typed].every(letter => letter === typed[0]), wanted = plain(same ? typed[0]! : typed), from = same ? at + 1 : at;
  for (let step = 0; step < rows.length; step++) { const index = (from + step) % rows.length; if (plain(rows[index]!.item.label).startsWith(wanted)) return index; }
  return undefined;
}
/** The selection after choosing `id`: alone, added or taken back (`toggle`), or everything from `anchor` to it (`range`).
 * Undefined when that is what is chosen already. */
export function treeChoice(rows: readonly TreeRow[], selected: readonly string[], id: string, anchor: string | undefined, how: { toggle?: boolean; range?: boolean }) {
  const changed = (next: string[]) => next.length === selected.length && next.every(one => selected.includes(one)) ? undefined : next;
  if (how.range && anchor !== undefined) {
    const from = rows.findIndex(row => row.item.id === anchor), to = rows.findIndex(row => row.item.id === id);
    if (from >= 0 && to >= 0) return changed(rows.slice(Math.min(from, to), Math.max(from, to) + 1).filter(row => !row.item.disabled).map(row => row.item.id));
  }
  return changed(how.toggle ? selected.includes(id) ? selected.filter(other => other !== id) : [...selected, id] : [id]);
}
