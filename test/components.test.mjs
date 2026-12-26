import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";
import solid from "vite-plugin-solid";

const server = await createServer({
  configFile: false,
  plugins: [solid({ ssr: true, hot: false })],
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, ws: false, watch: null },
});
after(() => server.close());
const { Card, Wait } = await server.ssrLoadModule("/src/index.tsx");
// The Solid that the kit got: from node for 1.9, through Vite for 2.
const load = import.meta.resolve("vite-plugin-solid").endsWith("/index.js") ? name => server.ssrLoadModule(name) : name => import(name);
const { createComponent } = await load("solid-js"), { renderToString } = await load("solid-js/web");
const render = (component, props) => renderToString(() => createComponent(component, props));

test("a hint-only card renders the supplied header content", () => {
  const html = render(Card, { hint: "This account is read-only." });
  assert.match(html, /class="kit-card-head"/);
  assert.match(html, /class="kit-hint">This account is read-only\./);
});

test("labeled and decorative waits both forward class and style", () => {
  const appearance = { class: "custom-wait", style: { "--accent": "royalblue" } };
  const labeled = render(Wait, { ...appearance, label: "Loading" });
  assert.match(labeled, /class="kit-waiting custom-wait ?"/);
  assert.match(labeled, /role="status"/);
  assert.match(labeled, /--accent:royalblue/);
  const decorative = render(Wait, appearance);
  assert.match(decorative, /class="kit-wait custom-wait ?"/);
  assert.match(decorative, /aria-hidden="true"/);
  assert.match(decorative, /--accent:royalblue/);
});
