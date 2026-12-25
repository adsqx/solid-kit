// Tiles, Track and Loader in Solid, React and Angular.
import assert from "node:assert/strict";
import { frameworks } from "./frameworks.mjs";

const data = `const ring = [[0, 0], [60, 10], [100, 0], [90, 60], [10, 50]], places = [{ value: "ring", label: "Ring", eyebrow: "Track", hint: "3.4 km" }, { value: "coast", label: "Coast" }, { value: "pine", label: "Pine", disabled: true }]; window.picked = [];`;
const fixtures = {
  solid: `import { createComponent as c, createSignal } from "solid-js"; import { render } from "solid-js/web"; import { Loader, Tiles, Track } from "./src/index"; ${data}
    const [place, setPlace] = createSignal("ring"), [read, setRead] = createSignal(40), [points, setPoints] = createSignal(ring); window.set = next => { if ("read" in next) setRead(next.read); if (next.points) setPoints(next.points); };
    render(() => [c(Tiles, { label: "Place", options: places.map(item => ({ ...item, media: c(Track, { look: "line", points: ring, closed: true }) })), get value() { return place(); }, onChange: next => { window.picked.push(next); if (!window.keep) setPlace(next); } }),
      c(Track, { label: "Map", closed: true, get points() { return points(); } }), c(Loader, { label: "Loading", note: "the track", get value() { return read(); } })], document.getElementById("app"));`,
  react: `import { createElement as h, useState } from "react"; import { createRoot } from "react-dom/client"; import { flushSync } from "react-dom"; import { Loader, Tiles, Track } from "./adapters/react/index"; ${data}
    function App() { const [place, setPlace] = useState("ring"), [read, setRead] = useState(40), [points, setPoints] = useState(ring); window.set = next => flushSync(() => { if ("read" in next) setRead(next.read); if (next.points) setPoints(next.points); });
      return [h(Tiles, { key: 1, label: "Place", options: places.map(item => ({ ...item, media: h(Track, { look: "line", points: ring, closed: true }) })), value: place, onChange: next => { window.picked.push(next); if (!window.keep) setPlace(next); } }),
        h(Track, { key: 2, label: "Map", closed: true, points }), h(Loader, { key: 3, label: "Loading", note: "the track", value: read })]; }
    createRoot(document.getElementById("app")).render(h(App));`,
  angular: `import "@angular/compiler"; import { ChangeDetectorRef, Component, inject, provideZonelessChangeDetection } from "@angular/core"; import { bootstrapApplication } from "@angular/platform-browser"; import { Loader, Tiles, Track } from "./dist/angular/adapters/angular/index.js"; ${data}
    class App { place = "ring"; read = 40; points = ring; ring = ring; places = places; changes = inject(ChangeDetectorRef); constructor() { window.set = next => { Object.assign(this, next); this.changes.markForCheck(); }; }
      choose(next) { window.picked.push(next); if (!window.keep) this.place = next; } }
    Component({ selector: "app-root", imports: [Loader, Tiles, Track], template: '<kit-tiles label="Place" [options]="places" [value]="place" (valueChange)="choose($event)"><ng-template><svg kitTrack look="line" [points]="ring" closed></svg></ng-template></kit-tiles>'
      + '<svg kitTrack label="Map" closed [points]="points"></svg><kit-loader label="Loading" note="the track" [value]="read"/>' })(App);
    bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });`,
};
const shapes = new Set();

await frameworks("tiles", fixtures, async (page, where) => {
  const settled = () => page.evaluate(() => new Promise(done => setTimeout(done, 80))), chosen = () => page.locator(".kit-tile > input:checked").evaluateAll(all => all.map(one => one.value));
  const group = page.getByRole("radiogroup", { name: "Place" }), radio = name => group.getByRole("radio", { name });
  assert.equal(await group.getByRole("radio").count(), 3, where);
  assert.deepEqual(await chosen(), ["ring"], where);
  await group.locator(".kit-tile", { hasText: "Coast" }).click({ position: { x: 8, y: 8 } }); await settled();
  assert.deepEqual(await chosen(), ["coast"], where + "all of a card can be pressed");
  await radio(/Coast/).press("ArrowDown"); await settled();
  assert.deepEqual(await chosen(), ["ring"], where + "arrows pass a card that is off");
  await page.evaluate(() => { window.keep = true; }); await group.locator(".kit-tile", { hasText: "Coast" }).click(); await settled();
  assert.deepEqual(await chosen(), ["ring"], where + "the page kept the old one");
  assert.deepEqual(await page.evaluate(() => window.picked), ["coast", "ring", "coast"], where);
  assert.equal(await radio(/Pine/).isDisabled(), true, where);

  const map = page.getByRole("img", { name: "Map" }), line = map.locator(".kit-track-line");
  assert.equal(await page.getByRole("img").count(), 1, where + "small pictures are not read out");
  assert.equal(await map.locator(".kit-track-run").first().evaluate(dot => getComputedStyle(dot).offsetPath.startsWith("path(")), true, where);
  shapes.add(await line.getAttribute("d") + (await map.getAttribute("viewBox")) + (await map.locator(".kit-track-start").getAttribute("transform")));
  assert.equal(shapes.size, 1, where + "every framework draws the same line");
  const inside = await map.evaluate(svg => { const box = svg.viewBox.baseVal, path = svg.querySelector(".kit-track-line").getBBox(); return path.x >= 4 && path.y >= 4 && path.x + path.width <= box.width - 4 && path.y + path.height <= box.height - 4; });
  assert.equal(inside, true, where + "the line and its bed fit");
  const before = await line.getAttribute("d");
  await page.evaluate(() => window.set({ points: [[0, 0], [10, 10], [20, 0]] })); await settled();
  assert.notEqual(await line.getAttribute("d"), before, where);

  const bar = page.getByRole("progressbar", { name: "Loading" });
  assert.equal(await bar.getAttribute("aria-valuenow"), "40", where);
  await page.evaluate(() => window.set({ read: 140 })); await settled();
  assert.deepEqual([await bar.getAttribute("aria-valuenow"), await page.locator(".kit-loader-value").innerText()], ["100", "100 %"], where);
  await page.evaluate(() => window.set({ read: undefined })); await settled();
  assert.deepEqual([await bar.getAttribute("aria-valuenow"), await bar.getAttribute("data-busy"), await page.locator(".kit-loader-value").count()], [null, "", 0], where + "not measured");
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await map.locator(".kit-track-run").first().evaluate(dot => getComputedStyle(dot).display), "none", where);
});
