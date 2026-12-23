import { render } from "solid-js/web";
import "../src/tokens.css";
import { catalog, windows, type Own } from "./catalog";

const host = document.getElementById("app")!, own: Own = { class: "own", style: { "outline-width": "7px" }, "data-own": "yes" };
// Listeners that blocks put on the page itself: all of them must go away with the block.
let listening = 0;
for (const target of [document, window]) {
  const add = target.addEventListener, remove = target.removeEventListener, seen = new Set<unknown>();
  // Solid's own delegation adds one listener per kind of event for the life of the page.
  const solid = (args: unknown[]) => args.length < 3;
  target.addEventListener = function (this: EventTarget, ...args: Parameters<typeof add>) { if (!solid(args) && !seen.has(args[1])) { seen.add(args[1]); listening++; } add.apply(this, args); };
  target.removeEventListener = function (this: EventTarget, ...args: Parameters<typeof remove>) { if (seen.delete(args[1])) listening--; remove.apply(this, args); };
}
Object.assign(window, {
  /** For every block: how often each slot was built, and whether the page's own class, style and attribute reached one element. */
  ask() {
    const answer: Record<string, { built: Record<string, number>; taken: boolean; builtIn: boolean; left: number }> = {};
    for (const [name, make] of Object.entries({ ...catalog, ...windows })) {
      const built: Record<string, number> = {}, before = listening;
      const stop = render(() => make(own, slot => { built[slot] = (built[slot] ?? 0) + 1; return <i data-slot={slot}>{slot}</i>; }), host);
      const shown = host.querySelectorAll("[data-slot]").length, element = host.querySelector<HTMLElement>("[data-own=yes]");
      answer[name] = { built, taken: Boolean(element?.classList.contains("own") && element.style.outlineWidth === "7px"), builtIn: name === "Tooltip" || /Field(Error)?$/.test(name) && name !== "Field" || Boolean(element && element.classList.length > 1), left: 0 };
      if (shown !== Object.keys(built).length) answer[name]!.built["shown"] = shown;
      stop(); answer[name]!.left = listening - before;
    }
    return answer;
  },
});
