import { batch, createMemo } from "solid-js";
import { createStore } from "solid-js/store";
import { seed, groups, list, metric } from "./shared/data.js";

// Keep membership/identity separate from mutable quote data. IDs and names
// are stable; changing a quote only invalidates effects that read that value.
export function createLedger(query, mode, descending, selected, sortRows) {
  const [values, setValue] = createStore(
    Object.fromEntries(seed.map((row) => [row.id, row.value])),
  );
  const probe = globalThis.__ledgerGraph;
  const rows = seed.map((row) => ({
    ...row,
    get value() { return values[row.id]; },
  }));
  const changed = rows.filter((row) => row.id % 6 === 1);
  function update(amount = 1) {
    batch(() => {
      for (const { id } of changed) setValue(id, (value) => value + amount);
    });
  }
  // Keep the 0.2 reference ledger intact. The optional Kit projection caches
  // membership until the filter changes, then samples each sort key once.
  const visible = sortRows && createMemo(() => list(rows, query(), mode(), false));
  const items = createMemo(() => {
    if (probe) probe.lists++;
    if (!visible) return list(rows, query(), mode(), descending());
    return descending() ? sortRows(visible(), row => row.value, true) : visible();
  });
  // If a rank update doesn't change ordering, don't wake row/group renderers.
  const entry = createMemo(() => (selected() == null ? undefined : rows[selected() - 1]));
  const summary = createMemo(() => metric(rows, mode()));
  const group = createMemo(() => groups(rows, mode()));
  const scale = createMemo(() => Math.max(...group().map((x) => +x[1])));
  return { items, entry, summary, group, scale, update };
}
