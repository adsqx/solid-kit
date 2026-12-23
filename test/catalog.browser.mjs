// node test/catalog.browser.mjs: the same questions to every block of the kit.
import assert from "node:assert/strict";
import { onEveryScreen } from "./browser.mjs";

await onEveryScreen("catalog.html", async (page, profile) => {
  const answers = await page.evaluate(() => window.ask()), wrong = [];
  for (const [name, { built, taken, builtIn, left }] of Object.entries(answers)) {
    for (const [slot, times] of Object.entries(built)) if (times !== 1) wrong.push(`${name}.${slot} was built ${times} times`);
    if (!taken) wrong.push(name + " does not take class, style and data-*");
    if (!builtIn) wrong.push(name + " lost its own class");
    if (left) wrong.push(`${name} left ${left} listeners on the page`);
  }
  assert.deepEqual(wrong, []);
  await page.waitForFunction(() => !document.querySelector("#app > *"));  // the closing animations end too
  console.log(`Catalog: ${Object.keys(answers).length} blocks on ${profile}: every slot built once, class/style/data-* taken, nothing left behind`);
});
