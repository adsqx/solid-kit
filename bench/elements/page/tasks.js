/* Runs before everything else on the page. Work that a library puts off without a delay (React's scheduler, timers of 0 ms)
   waits in this queue. The stopwatch empties it by hand: the work is counted, the wait for a timer is not. When nobody
   measures, each task runs by itself as always. */
(() => {
  const waiting = new Map(), wait = window.setTimeout, forget = window.clearTimeout;
  const take = id => { const run = waiting.get(id); waiting.delete(id); if (run) run(); };
  const put = (run, ...given) => { const id = wait(() => take(id)); waiting.set(id, () => run(...given)); return id; };
  window.setTimeout = (run, delay, ...given) => delay > 0 || typeof run !== "function" ? wait(run, delay, ...given) : put(run, ...given);
  window.clearTimeout = id => { waiting.delete(id); forget(id); };
  window.setImmediate = put;
  window.clearImmediate = window.clearTimeout;
  /* One round; false when there was nothing to do. */
  window.runTasks = () => { const now = [...waiting.keys()]; now.forEach(take); return now.length > 0; };
})();
