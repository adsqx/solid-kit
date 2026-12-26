// For the pages of the tests and the demo, which are written as an app on 1.9 is.
import { createStore as store, getOwner, onSettled, runWithOwner } from "solid-js";
export const onMount = run => { const owner = getOwner(); onSettled(() => { runWithOwner(owner, run); }); };
/** With the paths of 1.9: set(3, "price", 7), set(3, row => ({ price: row.price * 2 })). */
export const createStore = first => {
  const [value, set] = store(first);
  return [value, (...path) => {
    const next = path.pop();
    if (!path.length) return set(next);
    set(draft => {
      const last = path.pop(), at = path.reduce((now, key) => now[key], draft), made = typeof next === "function" ? next(at[last]) : next;
      if (made && typeof made === "object" && !Array.isArray(made) && at[last]) Object.assign(at[last], made); else at[last] = made;
    });
  }];
};
