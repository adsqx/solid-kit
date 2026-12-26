// A track of segments in a box narrower than its words, and keys that a list of commands takes from the chat field, in Solid, React and Angular.
import assert from "node:assert/strict";
import { frameworks } from "./frameworks.mjs";

const data = `const words = [["a", "This quarter"], ["b", "This financial year"], ["c", "Everything so far"]].map(([value, label]) => ({ value, label })), said = window.said = []; window.set = () => {};
  const key = event => { said.push(event.key); if (event.key === "Enter" && window.commands) event.preventDefault(); };`, narrow = "width:240px";
const fixtures = {
  solid: `import { createComponent as c } from "solid-js"; import { render } from "solid-js/web"; import { ChatInput, Segments } from "./src/index"; ${data}
    render(() => { const box = document.createElement("div"); box.style.cssText = "${narrow}"; render(() => c(Segments, { label: "Period", look: "track", value: "a", onChange() {}, options: words }), box);
      return [box, c(ChatInput, { label: "Write", value: "/he", onInput() {}, onSend: text => said.push("sent " + text), onKeyDown: key })]; }, document.getElementById("app"));`,
  react: `import { createElement as h } from "react"; import { createRoot } from "react-dom/client"; import { ChatInput, Segments } from "./adapters/react/index"; ${data}
    createRoot(document.getElementById("app")).render([h("div", { key: 1, style: { width: 240 } }, h(Segments, { label: "Period", look: "track", value: "a", onChange() {}, options: words })),
      h(ChatInput, { key: 2, label: "Write", value: "/he", onInput() {}, onSend: text => said.push("sent " + text), onKeyDown: key })]);`,
  angular: `import "@angular/compiler"; import { Component, provideZonelessChangeDetection } from "@angular/core"; import { bootstrapApplication } from "@angular/platform-browser"; import { ChatInput, Segments } from "./dist/angular/adapters/angular/index.js"; ${data}
    class App { words = words; key = key; send = text => said.push("sent " + text); }
    Component({ selector: "app-root", imports: [ChatInput, Segments], template: '<div style="${narrow}"><kit-segments label="Period" look="track" value="a" [options]="words"/></div><kit-chat-input label="Write" value="/he" (key)="key($event)" (send)="send($event)"/>' })(App);
    bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });`,
};

await frameworks("tight", fixtures, async (page, where) => {
  const track = page.locator(".kit-segments"), last = track.getByRole("button", { name: "Everything so far" });
  const [box, inside] = await track.evaluate(node => [node.clientWidth, node.scrollWidth]);
  assert.ok(box <= 240 && inside > box, where + `the track keeps to its box and scrolls (${box}, ${inside})`);
  assert.ok(await last.evaluate(node => node.scrollWidth <= node.clientWidth), where + "words are whole");
  await track.getByRole("button", { name: "This quarter" }).focus(); await page.keyboard.press("Tab"); await page.keyboard.press("Tab"); await page.waitForTimeout(100);
  const [outer, chosen] = [await track.boundingBox(), await last.boundingBox()];
  assert.ok(chosen.x + chosen.width <= outer.x + outer.width + 1, where + "keys bring the last one on screen");

  const field = page.getByRole("textbox", { name: "Write" }), said = () => page.evaluate(() => window.said.splice(0));
  await page.evaluate(() => { window.commands = true; }); await field.press("Enter");
  assert.deepEqual(await said(), ["Enter"], where + "the list took the key");
  await page.evaluate(() => { window.commands = false; }); await field.press("Enter");
  assert.deepEqual(await said(), ["Enter", "sent /he"], where + "and gave it back");
});
