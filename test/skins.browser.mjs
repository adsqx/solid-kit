// node test/skins.browser.mjs: a skin looks the same alone and inside any other; stickers move; the strip rests.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { onEveryScreen } from "./browser.mjs";

await onEveryScreen("skins.html", async (page, profile) => {
  const names = await page.evaluate(() => window.names);
  assert.ok(names.length >= 7);
  const leaks = await page.evaluate(names => names.flatMap(name => {
    const alone = window.look(`[data-alone="${name}"]`);
    return names.flatMap(outer => { const inside = window.look(`[data-in="${outer}/${name}"]`), at = alone.findIndex((value, index) => value !== inside[index]); return at < 0 ? [] : [`${name} inside ${outer}: ` + alone[at].split(";").flatMap((value, index) => value === inside[at].split(";")[index] ? [] : [value + " became " + inside[at].split(";")[index]])]; });
  }), names);
  assert.deepEqual(leaks, []);
  const looks = await page.evaluate(names => names.map(name => window.look(`[data-alone="${name}"]`).join("\n")), names);
  assert.equal(new Set(looks).size, names.length, "every skin has a look of its own");

  // The colours of fintech: each is its own, dark ink reads on it, and it reads as text on the black button.
  const tints = [...(await readFile(new URL("../src/skins/fintech.css", import.meta.url), "utf8")).matchAll(/\[data-tint=(\w+)\]/g)].map(match => match[1]);
  const inks = await page.evaluate(tints => {
    const host = document.querySelector('[data-alone="fintech"]'), read = name => getComputedStyle(host).getPropertyValue(name).trim(), light = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255).map(part => part <= .04045 ? part / 12.92 : ((part + .055) / 1.055) ** 2.4).reduce((sum, part, i) => sum + part * [.2126, .7152, .0722][i], 0);
    const all = [undefined, ...tints].map(tint => { if (tint) host.dataset.tint = tint; const colour = read("--kit-tint"), ink = read("--kit-on-tint"); return [tint, colour, (light(colour) + .05) / (light(ink) + .05), (light(colour) + .05) / (light("#141414") + .05)]; });
    delete host.dataset.tint; return all;
  }, tints);
  assert.ok(tints.length >= 6 && new Set(inks.map(([, colour]) => colour)).size === inks.length, "every tint has a colour of its own");
  assert.deepEqual(inks.filter(([, , on, button]) => on < 4.5 || button < 4.5), []);

  const free = page.getByTestId("free"), drag = async (locator) => {
    await locator.scrollIntoViewIfNeeded();
    const from = await locator.boundingBox();
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2); await page.mouse.down(); await page.mouse.move(from.x + from.width / 2 + 40, from.y + from.height / 2 + 30, { steps: 4 });
    const held = await locator.getAttribute("data-held"); await page.mouse.up(); await page.waitForTimeout(250);
    const to = await locator.boundingBox(); return [held, Math.round(to.x - from.x), Math.round(to.y - from.y), await locator.getAttribute("data-held")];
  };
  assert.deepEqual(await drag(free), ["", 40, 30, null]);
  assert.deepEqual(await drag(free), ["", 40, 30, null], "the second move goes on from where the first one ended");
  assert.deepEqual(await drag(page.getByTestId("fixed")), [null, 0, 0, null]);
  assert.deepEqual(await free.evaluate(element => [element.dataset.mine, element.style.fontSize, getComputedStyle(element).rotate]), ["yes", "20px", "12deg"], "the page's own ref and style stay");
  await page.evaluate(() => window.setMovable(false));
  assert.deepEqual(await drag(free), [null, 0, 0, null]);

  assert.equal(await page.getByRole("img", { name: "A · B ·" }).count(), 1);
  const strip = page.getByRole("group", { name: "Rates" });
  assert.equal(await strip.getByRole("link").count(), 1, "the copy is hidden from readers and from the keyboard");
  const states = () => strip.evaluate(element => [...element.children].map(child => getComputedStyle(child).animationPlayState));
  await page.mouse.move(0, 0);
  assert.deepEqual(await states(), ["running", "running"]);
  await strip.focus(); assert.deepEqual(await states(), ["paused", "paused"]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.deepEqual(await strip.evaluate(element => [...element.children].map(child => getComputedStyle(child).animationName + " " + getComputedStyle(child).display)), ["none flex", "none none"]);
  await page.emulateMedia({ reducedMotion: null });

  const cards = page.getByTestId("fan").getByRole("button");
  assert.deepEqual(await cards.evaluateAll(all => all.map(card => getComputedStyle(card).rotate)), ["-7deg", "0deg", "7deg"]);
  await cards.first().focus(); await page.waitForTimeout(600);
  assert.equal(await cards.first().evaluate(card => getComputedStyle(card).rotate), "0deg");

  const [plain, wrong] = await Promise.all(["plain", "wrong"].map(id => page.getByTestId(id).boundingBox()));
  assert.deepEqual([plain.y, plain.height], [wrong.y, wrong.height], "a message under one field does not move the one beside it");
  console.log(`Skins on ${profile}: ${names.length} × ${names.length} nested without a leak, stickers move, the strip rests`);
});
