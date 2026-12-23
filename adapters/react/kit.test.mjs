import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";
import { bundle } from "./build.mjs";

const require = createRequire(import.meta.url);
const { createElement: h } = require("react");
const { renderToStaticMarkup: render } = require("react-dom/server");

// Reuse the Solid catalog so new slots are exercised by both renderers.
const source = await readFile(new URL("../../test/catalog.tsx", import.meta.url), "utf8");
const fixture = source.replace('"../src/index"', '"./index"').replaceAll("item()", "item").replaceAll("row()", "row")
  .replaceAll("class=", "className=").replaceAll('"outline-width"', '"outlineWidth"');
const [js] = await bundle(fixture + '\nexport { k };', {
  platform: "node", format: "cjs", packages: "external", loader: { ".css": "empty" }
});
const output = { exports: {} };
new Function("module", "require", js.text)(output, require);
const { k, catalog, windows } = output.exports;

test("SSR forwards caller styling and slots throughout the shared catalog", () => {
  const dom = new JSDOM("");
  const entries = Object.entries({ ...catalog, ...windows });
  assert(entries.length >= 80);
  for (const [name, make] of entries) {
    const node = make({ className: "own", style: { outlineWidth: "7px" }, "data-own": "yes" }, id => h("span", { "data-slot": id }, id));
    dom.window.document.body.innerHTML = render(node);
    const own = dom.window.document.querySelectorAll(".own[data-own=yes]");
    assert.equal(own.length, 1, name);
    assert.equal(own[0].style.outlineWidth, "7px", name);
    const slots = [...dom.window.document.querySelectorAll("[data-slot]")].map(el => el.dataset.slot);
    assert.equal(new Set(slots).size, slots.length, name + " repeated a slot");
  }
  dom.window.close();
});

test("zero is a slot, caller IDs and validation messages are connected", () => {
  const doc = JSDOM.fragment(render(h(k.Card, { title: 0, parts: { title: { id: "amount", className: "extra" } }, footer: 0 },
    h(k.TextField, { id: "price", label: "Price", hint: "USD", error: "Missing", "aria-describedby": "help price-hint" }))));
  assert.equal(doc.querySelector("section").getAttribute("aria-labelledby"), "amount");
  assert.equal(doc.querySelector("#amount.extra.kit-title").textContent, "0");
  assert.equal(doc.querySelector("footer").textContent, "0");
  assert.equal(doc.querySelector("label").htmlFor, "price");
  assert.equal(doc.querySelector("input").getAttribute("aria-describedby"), "help price-hint price-error");
  assert.equal(doc.querySelector("input").getAttribute("aria-invalid"), "true");
});

test("windowed server rendering is bounded and sorting puts blank values last", () => {
  const rows = Array.from({ length: 100000 }, (_, i) => ({ id: i }));
  let calls = 0;
  render(h(k.VirtualList, { label: "Prices", of: rows, size: 40, by: row => row.id }, row => { calls++; return h("li", null, row.id); }));
  assert(calls > 0 && calls <= 32);
  const items = [null, 8, 3, 10, undefined, NaN].map((x, id) => ({ id, x }));
  const table = JSDOM.fragment(render(h(k.DataTable, { label: "Table", rows: items, by: row => row.id, sort: { id: "a", down: true },
    columns: [{ id: "a", head: "Value", sort: row => row.x, cell: row => row.id }] })));
  assert.deepEqual([...table.querySelectorAll("td")].map(el => Number(el.textContent)), [3, 1, 2, 0, 4, 5]);
});
