/** Mark the longest increasing subsequence of old positions in new order.
 * -1 denotes a new row. The others outside this subsequence must move once. */
export function stationary(positions: Int32Array): Uint8Array {
  const size = positions.length;
  const tails = new Int32Array(size), previous = new Int32Array(size);
  let length = 0;
  for (let i = 0; i < size; i++) {
    const value = positions[i]!;
    if (value < 0) continue;
    let low = 0, high = length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (positions[tails[mid]!]! < value) low = mid + 1;
      else high = mid;
    }
    previous[i] = low ? tails[low - 1]! : -1;
    tails[low] = i;
    if (low === length) length++;
  }
  const keep = new Uint8Array(size);
  for (let i = length ? tails[length - 1]! : -1; i >= 0; i = previous[i]!) keep[i] = 1;
  return keep;
}

/** One element per key. The caller owns all the children of parent. */
export function reconcileRows(parent: Element & { moveBefore?: (node: Element, anchor: Element | null) => void }, before: readonly Element[], after: readonly Element[]) {
  let start = 0, oldEnd = before.length, end = after.length;
  while (start < oldEnd && start < end && before[start] === after[start]) start++;
  while (oldEnd > start && end > start && before[oldEnd - 1] === after[end - 1]) {
    oldEnd--; end--;
  }
  const anchor = after[end] ?? null;
  if (oldEnd === start) {
    for (let i = start; i < end; i++) parent.insertBefore(after[i]!, anchor);
    return;
  }
  if (end === start) {
    for (let i = start; i < oldEnd; i++) before[i]!.remove();
    return;
  }
  const old = new Map<Element, number>();
  for (let i = start; i < oldEnd; i++) old.set(before[i]!, i);
  const positions = new Int32Array(end - start);
  let retained = 0;
  for (let i = start; i < end; i++) {
    const at = old.get(after[i]!) ?? -1;
    positions[i - start] = at;
    if (at >= 0) retained++;
  }
  if (retained !== old.size) {
    const survivors = new Set(after.slice(start, end));
    for (const node of old.keys()) if (!survivors.has(node)) node.remove();
  }
  const keep = stationary(positions);
  const doc = parent.ownerDocument, active = doc.activeElement;
  for (let i = end - 1; i >= start; i--) {
    if (keep[i - start]) continue;
    const node = after[i]!, next = after[i + 1] ?? null;
    // Stateful moves keep focus, selection, and nested controls intact.
    if (positions[i - start]! >= 0 && parent.moveBefore && node.contains(active)) parent.moveBefore(node, next);
    else parent.insertBefore(node, next);
  }
  if (active && active !== doc.body && active.isConnected && doc.activeElement === doc.body &&
      active instanceof HTMLElement && parent.contains(active)) active.focus({ preventScroll: true });
}
