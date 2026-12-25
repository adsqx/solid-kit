// RangeSlider, TagsInput, FileDrop, Stepper and the names of Sparkline and Spinner in Solid, React and Angular.
import assert from "node:assert/strict";
import { frameworks } from "./frameworks.mjs";

const data = `const steps = [{ id: "cart", label: "Cart" }, { id: "address", label: "Address", note: "Where to send it" }, { id: "pay", label: "Payment" }]; window.log = []; window.set = () => {};
  const say = (what, value) => window.log.push([what, value]);`;
const fixtures = {
  solid: `import { createComponent as c, createSignal } from "solid-js"; import { render } from "solid-js/web"; import { FileDrop, RangeSlider, Sparkline, Spinner, Stepper, TagsInput } from "./src/index"; ${data}
    const [range, setRange] = createSignal([20, 60]), [tags, setTags] = createSignal(["one"]), [step, setStep] = createSignal("address");
    render(() => [c(RangeSlider, { label: "Price", step: 5, get value() { return range(); }, onValueChange: setRange, onValueCommit: next => say("range", next) }),
      c(TagsInput, { label: "Tags", max: 4, get value() { return tags(); }, onValueChange: next => { say("tags", next); setTags(next); } }),
      c(FileDrop, { label: "Attach", accept: ".txt,image/*", maxSize: 20, multiple: true, onFiles: files => say("files", files.map(file => file.name)), onReject: list => say("rejected", list.map(one => one.file.name + " " + one.why)) }),
      c(Stepper, { label: "Order", steps, get current() { return step(); }, onCurrentChange: setStep }),
      c(Sparkline, { values: [1, 3, 2], "aria-label": "Trend" }), c(Sparkline, { values: [1, 3, 2] }), c(Spinner, { "aria-label": "Reading" })], document.getElementById("app"));`,
  react: `import { createElement as h, useState } from "react"; import { createRoot } from "react-dom/client"; import { FileDrop, RangeSlider, Sparkline, Spinner, Stepper, TagsInput } from "./adapters/react/index"; ${data}
    function App() { const [range, setRange] = useState([20, 60]), [tags, setTags] = useState(["one"]), [step, setStep] = useState("address");
      return [h(RangeSlider, { key: 1, label: "Price", step: 5, value: range, onValueChange: setRange, onValueCommit: next => say("range", next) }),
        h(TagsInput, { key: 2, label: "Tags", max: 4, value: tags, onValueChange: next => { say("tags", next); setTags(next); } }),
        h(FileDrop, { key: 3, label: "Attach", accept: ".txt,image/*", maxSize: 20, multiple: true, onFiles: files => say("files", files.map(file => file.name)), onReject: list => say("rejected", list.map(one => one.file.name + " " + one.why)) }),
        h(Stepper, { key: 4, label: "Order", steps, current: step, onCurrentChange: setStep }),
        h(Sparkline, { key: 5, values: [1, 3, 2], "aria-label": "Trend" }), h(Sparkline, { key: 6, values: [1, 3, 2] }), h(Spinner, { key: 7, "aria-label": "Reading" })]; }
    createRoot(document.getElementById("app")).render(h(App));`,
  angular: `import "@angular/compiler"; import { Component, provideZonelessChangeDetection } from "@angular/core"; import { bootstrapApplication } from "@angular/platform-browser"; import { FileDrop, RangeSlider, Sparkline, Spinner, Stepper, TagsInput } from "./dist/angular/adapters/angular/index.js"; ${data}
    class App { range = [20, 60]; tags = ["one"]; step = "address"; steps = steps; say = say;
      took(files) { say("files", files.map(file => file.name)); } left(list) { say("rejected", list.map(one => one.file.name + " " + one.why)); } }
    Component({ selector: "app-root", imports: [FileDrop, RangeSlider, Sparkline, Spinner, Stepper, TagsInput], template: '<kit-range-slider label="Price" step="5" [value]="range" (valueChange)="range = $event" (valueCommit)="say(\\'range\\', $event)"/>'
      + '<kit-tags-input label="Tags" max="4" [value]="tags" (valueChange)="say(\\'tags\\', $event); tags = $event"/>'
      + '<kit-file-drop label="Attach" accept=".txt,image/*" [maxSize]="20" multiple (files)="took($event)" (rejected)="left($event)"/>'
      + '<kit-stepper label="Order" [steps]="steps" [current]="step" (currentChange)="step = $event"/>'
      + '<kit-sparkline [values]="[1, 3, 2]" aria-label="Trend"/><kit-sparkline [values]="[1, 3, 2]"/><kit-spinner aria-label="Reading"/>' })(App);
    bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });`,
};

await frameworks("extras", fixtures, async (page, where, screen) => {
  const settled = () => page.evaluate(() => new Promise(done => setTimeout(done, 80)));
  const log = () => page.evaluate(() => window.log.splice(0));
  const low = page.getByRole("slider", { name: "Price: from" }), high = page.getByRole("slider", { name: "Price: to" });
  const ends = async () => [await low.inputValue(), await high.inputValue()];

  assert.deepEqual(await ends(), ["20", "60"], where);
  assert.equal(await page.getByRole("img", { name: "Trend" }).count(), 1, where + "a chart named with aria-label is read out");
  assert.equal(await page.getByRole("status", { name: "Reading" }).count(), 1, where);
  assert.deepEqual(await page.locator(".kit-spark").evaluateAll(all => all.map(one => one.getAttribute("aria-hidden"))), [null, "true"], where + "one without a name is a decoration");
  await low.focus(); await low.press("ArrowRight"); await settled();
  assert.deepEqual(await ends(), ["25", "60"], where + "a key moves one end");
  assert.deepEqual((await log()).at(-1), ["range", [25, 60]], where);
  await low.press("End"); await settled();
  assert.deepEqual(await ends(), ["60", "60"], where + "the ends do not cross");
  await high.press("Home"); await settled();
  assert.deepEqual(await ends(), ["60", "60"], where);
  const line = await page.locator(".kit-range-line").boundingBox(), y = line.y + line.height / 2;
  await page.mouse.move(line.x + line.width * 0.9, y); await page.mouse.down(); await settled();
  assert.deepEqual(await ends(), ["60", "90"], where + "a press on the line moves the nearer end");
  await page.mouse.move(line.x + line.width * 0.75, y, { steps: 3 }); await page.mouse.up(); await settled();
  assert.deepEqual(await ends(), ["60", "75"], where + "and drags it");
  await log();
  await page.mouse.click(line.x + line.width * 0.1, y); await settled();
  assert.deepEqual(await ends(), ["10", "75"], where);
  assert.deepEqual((await log()).at(-1), ["range", [10, 75]], where);

  const input = page.getByRole("textbox", { name: "Tags" });
  await input.fill("two"); await input.press("Enter"); await settled();
  await input.pressSequentially("three,"); await settled();
  await input.fill("Two"); await input.press("Enter"); await settled();
  assert.deepEqual((await log()).at(-1), ["tags", ["one", "two", "three"]], where + "once each");
  await input.fill("");
  await input.evaluate(node => { const data = new DataTransfer(); data.setData("text/plain", "four; five"); node.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true })); }); await settled();
  assert.deepEqual((await log()).at(-1), ["tags", ["one", "two", "three", "four"]], where + "a paste up to the most");
  assert.equal(await input.inputValue(), "five", where + "the rest stays to be seen");
  await input.fill(""); await input.press("Backspace"); await settled();
  assert.deepEqual((await log()).at(-1), ["tags", ["one", "two", "three"]], where);
  await page.getByRole("button", { name: "Remove two" }).click(); await settled();
  assert.deepEqual((await log()).at(-1), ["tags", ["one", "three"]], where);

  await page.getByLabel("Attach").setInputFiles([{ name: "a.txt", mimeType: "text/plain", buffer: Buffer.from("hello") }, { name: "b.pdf", mimeType: "application/pdf", buffer: Buffer.from("x") }, { name: "big.png", mimeType: "image/png", buffer: Buffer.alloc(30) }]);
  await settled();
  assert.deepEqual(await log(), [["rejected", ["b.pdf type", "big.png size"]], ["files", ["a.txt"]]], where + "sorted out");
  const drop = page.locator(".kit-file-drop");
  await drop.evaluate(node => { const data = new DataTransfer(); data.items.add(new File(["x"], "c.png", { type: "image/png" })); window.data = data;
    node.dispatchEvent(new DragEvent("dragover", { dataTransfer: data, bubbles: true, cancelable: true })); });
  await settled(); assert.equal(await drop.getAttribute("data-over") !== null, true, where + "shows where it lands");
  await drop.evaluate(node => node.dispatchEvent(new DragEvent("drop", { dataTransfer: window.data, bubbles: true, cancelable: true }))); await settled();
  assert.deepEqual(await log(), [["files", ["c.png"]]], where + "dropped");
  assert.equal(await drop.getAttribute("data-over"), null, where);

  const order = page.getByRole("list", { name: "Order" });
  assert.equal(await order.locator("[aria-current=step]").innerText().then(text => text.includes("Address")), true, where);
  assert.equal(await order.getByRole("button").count(), 1, where + "only what is done can be gone back to");
  await order.getByRole("button", { name: "Cart" }).click(); await settled();
  assert.equal(await order.getByRole("button").count(), 0, where);
  if (screen === "phone") {
    assert.ok((await low.boundingBox()).height >= 44, where + "easy to touch");
    assert.ok((await order.boundingBox()).height < 70, where + "one line");
  }
});
