import { For, createMemo } from "solid-js";

// Exact PR4 behavior, preserved as a benchmark control.
export function Each(props) {
  const rowAccess = globalThis.__ledgerGraph;
  const items = createMemo(() => new Map(props.of.map(item => [props.by(item), item])));
  return <For each={[...items().keys()]} fallback={props.fallback}>{key => {
    let last = items().get(key);
    return props.children(() => { if (rowAccess) rowAccess.reads++; return last = items().get(key) ?? last; });
  }}</For>;
}
