// Moving a focused control with ordinary DOM insertion can make focus fall
// back to body even when the keyed node survives. Keep this policy at the
// live dashboard boundary, where we know the row set is being reordered,
// not in all list renders or in the underlying component library.
const retain = new URLSearchParams(location.search).get("focus") !== "observe";

export function runRankUpdate(sorted, change) {
  const active = sorted && retain ? document.activeElement : null;
  const target = active instanceof HTMLElement && active.closest("tbody tr[data-id]") ? active : null;
  change();
  if (!target) return;

  const restore = () => {
    if (target.isConnected && document.activeElement === document.body) {
      target.focus({preventScroll:true});
    }
  };
  // Solid commits synchronously for this transaction. Svelte and React can
  // flush state in a microtask: check after that commit too. We never move
  // focus away from a different control or restore a removed row.
  if (document.activeElement === document.body) restore();
  else queueMicrotask(restore);
}
