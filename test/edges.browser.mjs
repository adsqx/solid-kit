// node test/edges.browser.mjs: what goes wrong at the edges. Every check says what must hold, and all of them run before the test fails.
import assert from "node:assert/strict";
import { focused, onEveryScreen } from "./browser.mjs";

await onEveryScreen("edges.html", async (page, profile) => {
  const phone = profile === "phone", failed = [], button = name => page.getByRole("button", { name, exact: true }), press = keys => page.keyboard.press(keys);
  const said = () => page.evaluate(() => window.said()), forget = () => page.evaluate(() => window.forget()), tell = (name, value) => page.evaluate(([name, value]) => { window[name](value); }, [name, value]);
  const css = (selector, name) => page.locator(selector).evaluate((element, name) => getComputedStyle(element).getPropertyValue(name).trim(), name), pause = time => page.waitForTimeout(time);
  const check = async (what, run) => {
    await forget();
    await run().catch(error => failed.push(`${profile}, ${what}: ${error.message.split("\n").slice(0, 6).join(" | ")}`));
    await page.evaluate(() => { window.open(""); window.side(false); window.toast.close(); }); await press("Escape"); await pause(160);
  };

  // Parts.
  await check("a part takes what the page gives it next to its own class, also from a signal", async () => {
    assert.deepEqual(await page.evaluate(() => window.undressed("mine")), []);
    await tell("mine", "other two"); assert.deepEqual(await page.evaluate(() => window.undressed("other two")), []); await tell("mine", "mine");
  });
  await check("a block whose props all come from a signal follows it", async () => {
    const seen = () => page.locator("#whole [data-n]").evaluateAll(all => all.map(element => [element.tagName.toLowerCase(), element.getAttribute("class").trim(), element.dataset.n, element.getAttribute("type") ?? element.dataset.tone ?? ""].join("|")));
    const blocks = (word, n) => ["section|kit-card|plain", "input||text", "button|kit-button|button", "a|kit-choice-item kit-nav-item|", "a|kit-button|", "input|kit-check|checkbox", "div|kit-stat|", "div|kit-progress|", "div|kit-bubble-card|plain", "details|kit-fold|", "svg||", "span|kit-avatar|"]
      .map(line => { const [tag, name, last] = line.split("|"); return [tag, [name, word].filter(Boolean).join(" "), n, last].join("|"); });
    assert.deepEqual((await seen()).map(line => line.replace(/kit-card (?=kit-bubble)/, "")), blocks("one", "1"));
    await page.getByRole("heading", { name: "First" }).first().waitFor();
    await tell("whole", { class: "two", title: "Second", hint: "More", "data-n": 2 });
    assert.deepEqual((await seen()).map(line => line.replace(/kit-card (?=kit-bubble)/, "")), blocks("two", "2"));
    await page.getByRole("heading", { name: "Second" }).first().waitFor(); await page.locator("#whole .kit-card-head .kit-hint", { hasText: "More" }).first().waitFor();
    const box = page.locator("#whole input[type=checkbox]"); await box.click(); assert.equal(await box.isChecked(), true); assert.deepEqual(await said(), ["kept"]);
  });
  await check("only a table that does not fit fades at its end", async () => {
    const mask = () => page.getByRole("region", { name: "Quotes" }).evaluate(element => getComputedStyle(element).maskImage !== "none");
    await pause(60); assert.equal(await mask(), false);
    await button("Widen").click(); await pause(60); assert.equal(await mask(), true);
    await button("Widen").click(); await pause(60); assert.equal(await mask(), false);
  });
  await check("the keyboard gets into tabs whose chosen one does not work", async () => {
    assert.equal(await page.getByRole("tablist", { name: "Off first" }).getByRole("tab", { name: "On" }).getAttribute("tabindex"), "0");
  });

  // Windows.
  await check("a window stays while the page does not close it", async () => {
    await button("Open kept").click();
    const kept = page.getByRole("dialog", { name: "Kept" });
    for (let time = 0; time < 4; time++) await press("Escape");
    await kept.getByRole("button", { name: "Send" }).click(); await pause(60);
    assert.equal(await kept.evaluate(element => element.open && element.matches(":modal")), true);
    assert.deepEqual((await said()).filter(word => word === "asked").length, 5);
    assert.ok((await said()).includes("key Escape"));
  });
  await check("a press on the padding of a window is not a press outside", async () => {
    await button("Open kept").click(); await pause(250);
    const box = await page.getByRole("dialog", { name: "Kept" }).boundingBox();
    await page.mouse.click(box.x + 4, box.y + box.height / 2);
    assert.deepEqual(await said(), []);
    await page.mouse.click(5, 5);
    assert.deepEqual(await said(), ["asked"]);
  });
  await check("a form with method=dialog closes through the page, and the focus the page sets stays", async () => {
    await button("Open free").click(); await button("Done").click();
    await page.getByRole("dialog", { name: "Free" }).waitFor({ state: "detached" });
    assert.equal(await focused(button("Other")), true);
  });
  await check("a window in the middle of the screen where * {margin:0} is set", async () => {
    await page.addStyleTag({ content: "* {margin:0;}" }); await button("Open nested").click(); await pause(250);
    const box = await page.getByRole("dialog", { name: "Nested" }).boundingBox(), { width } = page.viewportSize();
    assert.ok(Math.abs(box.x - (width - box.x - box.width)) < 2, JSON.stringify(box));
  });
  await check("a command may open the next window", async () => {
    await tell("open", "command"); await press("Enter");
    await page.getByRole("dialog", { name: "Nested" }).waitFor(); await pause(160);
    assert.equal(await page.getByRole("dialog").count(), 1);
    assert.equal(await page.getByRole("dialog", { name: "Nested" }).evaluate(element => element.contains(document.activeElement)), true);
  });

  // Panels.
  await check("the focus goes into a panel and back, and a press on words keeps it open", async () => {
    await button("Panel button").click();
    const panel = page.getByRole("dialog", { name: "Panel" });
    assert.equal(await panel.evaluate(element => element.contains(document.activeElement)), true);
    await panel.getByText("Plain words").click(); await press("Tab");
    assert.equal(await focused(button("Window from panel")), true);
    await press("Escape"); await pause(20);
    assert.equal(await focused(button("Panel button")), true);
  });
  await check("a panel stays while a window that it opened is on top", async () => {
    await button("Panel button").click(); await button("Window from panel").click();
    const nested = page.getByRole("dialog", { name: "Nested" });
    await nested.waitFor(); await pause(200); await nested.getByRole("button", { name: "Close nested" }).click(); await pause(20);
    assert.equal(await page.getByRole("dialog", { name: "Panel" }).isVisible(), true);
    assert.equal(await focused(button("Window from panel")), true);
  });
  await check("a panel goes with its button when the page above it grows", async () => {
    await button("Panel button").click(); await pause(200);
    const gap = () => page.evaluate(() => { const panel = document.querySelector('[aria-label="Panel"]').getBoundingClientRect(), at = document.querySelector('[aria-controls]:not([role])').getBoundingClientRect(); return Math.round(panel.top - at.bottom); });
    const before = await gap();
    await tell("tall", 120); await pause(120);
    assert.equal(await gap(), before); await tell("tall", 20);
  });
  if (!phone) await check("a hint belongs to the button inside, can be read with the pointer, and is silent over the panel", async () => {
    await button("Tipped button").hover();
    const tip = page.getByRole("tooltip");
    await tip.waitFor();
    assert.equal(await button("Tipped button").evaluate(element => element.getAttribute("aria-describedby") === document.querySelector("[role=tooltip]").id), true);
    await tip.hover(); await pause(250);
    assert.equal(await tip.count(), 1);
    await button("Tipped button").click(); await page.getByText("Inside tipped").hover(); await pause(250);
    assert.equal(await tip.count(), 0);
  });

  // Menus.
  await check("fresh data in an open menu keeps the focus and the row", async () => {
    await button("Live menu").click();
    const first = page.getByRole("menuitem", { name: /^New file/ });
    await first.evaluate(element => { window.row = element; }); await tell("tick"); await pause(20);
    assert.match(await first.innerText(), /New file [1-9]/);
    assert.equal(await first.evaluate(element => element === window.row && element === document.activeElement), true);
  });
  await check("letters with a space find a name, the arrow goes into a menu that is already open", async () => {
    await button("Live menu").click(); await pause(20); await page.keyboard.type("new fo");
    assert.equal(await focused(page.getByRole("menuitem", { name: "New folder" })), true);
    const more = page.getByRole("menuitem", { name: "More" }), deep = page.getByRole("menuitem", { name: /^Deep/ });
    if (phone) await press("End"); else { await more.hover(); await deep.waitFor(); }
    await press("ArrowRight"); await pause(20);
    assert.equal(await focused(deep), true);
  });
  await check("Tab closes the whole menu and goes on from its button", async () => {
    await button("Live menu").click(); await press("End"); await press("ArrowRight"); await pause(20); await press("Tab");
    assert.equal(await page.getByRole("menu").count(), 0);
    assert.equal(await focused(button("After menu")), true);
  });
  await check("a press on a name keeps the keys working, and a group says its name", async () => {
    await button("Named").click(); await page.getByText("Just words").click(); await press("ArrowDown");
    assert.equal(await focused(page.getByRole("group", { name: "Sizes" }).getByRole("menuitemradio", { name: "Small" })), true);
  });
  if (!phone) await check("the pointer opens the next menu of a bar", async () => {
    await page.getByRole("menuitem", { name: "First menu" }).click(); await page.getByRole("menuitem", { name: "Second menu" }).hover();
    await page.getByRole("menuitem", { name: "Beta" }).waitFor();
    assert.equal(await page.getByRole("menuitem", { name: "Alpha" }).count(), 0);
  });
  await check("a finger that rests opens the menu, and lifting it presses nothing", async () => {
    const touch = type => page.locator("#long").evaluate((element, type) => { const box = element.getBoundingClientRect(); element.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerType: "touch", isPrimary: true, clientX: box.left + 5, clientY: box.top + 5 })); }, type);
    await touch("pointerdown"); await page.getByRole("menuitem", { name: "Copy it" }).waitFor();
    await touch("pointerup"); await page.locator("#long").evaluate(element => element.click());
    assert.deepEqual(await said(), []);
    await pause(80); await press("Escape"); await page.locator("#long").evaluate(element => element.click());
    assert.deepEqual(await said(), ["click under"]);
  });

  // Lists and forms.
  await check("the form does not go without a town and a day, and the focus goes to the first", async () => {
    await button("Send all").click(); await pause(50);
    assert.deepEqual((await said()).filter(word => word.startsWith("sent")), []);
    assert.equal(await focused(page.getByRole("combobox", { name: "Town" })), true);
  });
  await check("one letter goes through the names, fresh options keep their rows, Enter sends nothing", async () => {
    const town = page.getByRole("combobox", { name: "Town" }), on = () => page.locator(".kit-choice-item[data-active]").innerText();
    await town.focus(); await press("b"); assert.match(await on(), /Berlin/); await press("b"); assert.match(await on(), /Bergen/); await press("b"); assert.match(await on(), /Basel/);
    await page.locator("[role=option]").first().evaluate(element => { window.row = element; }); await tell("tick"); await pause(20);
    assert.equal(await page.locator("[role=option]").first().evaluate(element => element === window.row), true);
    await press("Enter"); assert.match(await town.innerText(), /Basel/);
    assert.deepEqual(await said(), []);
    await page.locator(".kit-select", { hasText: "Town" }).getByRole("button", { name: "Clear" }).click();
    assert.equal(await town.innerText(), "Choose"); assert.equal(await focused(town), true);
  });
  await check("a server list: the words, then nothing, and a chosen one stays known", async () => {
    const list = page.getByRole("combobox", { name: "Found" });
    await list.fill("os"); await page.getByRole("option", { name: "Oslo" }).click(); await press("Escape");
    assert.deepEqual(await said(), ["query os", "query "]);
    assert.equal(await button("Without Oslo").count(), 1);
  });
  await check("the day: attributes on the button, a list that goes back, the form with everything", async () => {
    const day = page.locator("[data-day-field]");
    assert.equal(await day.evaluate(element => element.matches("button.mine.kit-select-button")), true);
    await day.click();
    const month = page.getByRole("combobox", { name: "Miesiąc" });
    await month.selectOption("12"); assert.equal(await month.inputValue(), "08");
    await page.locator('[data-day="2026-08-20"]').click();
    const town = page.getByRole("combobox", { name: "Town" });
    await town.click(); await page.getByRole("option", { name: /Oslo/ }).click();
    const digits = page.getByRole("textbox", { name: "Digits" });
    await digits.focus(); await page.evaluate(() => navigator.clipboard.writeText("123 456")); await press("ControlOrMeta+v");
    assert.equal(await digits.inputValue(), "123456");
    await button("A").focus(); await press("ArrowRight"); assert.equal(await focused(button("B")), true); await press("Enter");
    await button("Send all").click();
    assert.match((await said()).at(-1), /sent town=no&day=2026-08-20&side=b/);
  });
  await check("a choice that the page does not take goes back, and the page's own handler comes first", async () => {
    await page.getByRole("radio", { name: "Y" }).click();
    assert.equal(await page.getByRole("radio", { name: "X" }).isChecked(), true);
    await button("Guarded").click();
    assert.deepEqual(await said(), ["radio y", "own click"]);
  });
  await check("options of one name stand in a group with that name", async () => {
    await page.getByRole("combobox", { name: "Grouped" }).click();
    assert.deepEqual(await page.getByRole("group", { name: "Fruit" }).getByRole("option").allTextContents(), ["Apple", "Cherry"]);
    await press("ArrowDown"); await press("ArrowDown");
    assert.equal(await page.locator(".kit-choice-item[data-active]").innerText(), "Cherry");
  });

  // Looks.
  await check("a theme and a skin in any order", async () => {
    assert.deepEqual([await css("#dark-skin", "--ink"), await css("#light-skin", "--ink"), await css("#dark-in-skin", "--ink")], ["#fafafa", "#0a0a0a", "#fafafa"]);
  });
  await check("a block does not dress what is put into it", async () => {
    assert.equal(await css("#alert p strong", "display"), "inline");
    assert.notEqual(await css("#inner", "padding-top"), "0px");
    assert.equal(await css("#prose .kit-code-block > pre", "border-top-width"), "0px");
    assert.equal(await css("#prose .kit-rows", "margin-top"), "0px");
    assert.equal(await page.locator("#toned small").evaluate(element => { const probe = document.body.appendChild(document.createElement("i")); probe.style.color = "var(--positive)"; const same = getComputedStyle(probe).color === getComputedStyle(element).color; probe.remove(); return same; }), true, "a tone has its colour without other blocks");
  });

  // Records.
  await check("a table takes a height later, attributes of a row are live, a row that moves keeps the focus", async () => {
    const table = page.getByRole("region", { name: "Later" });
    await tell("high", "70px"); await table.evaluate(element => { element.scrollTop = 60; }); await pause(60);
    assert.match(await table.getAttribute("style"), /outline-width.*max-height: ?70px/); await tell("high", undefined);
    await button("Item 1").focus(); await tell("sort", 4); await pause(30);
    assert.equal(await focused(button("Item 1")), true);
    assert.deepEqual(await table.locator("tbody tr", { hasText: "Item 1" }).evaluate(row => [row.dataset.price, row.className]), ["4", "dear"]);
    assert.equal(await page.getByRole("checkbox", { name: "Wszystkie" }).count(), 1);
  });
  await check("the arrow of the pages keeps the focus to the end", async () => {
    const next = button("Next page");
    await next.focus(); await press("Enter"); await press("Enter"); await press("Enter");
    assert.equal(await focused(next), true); assert.equal(await next.getAttribute("aria-disabled"), "true");
    assert.equal(await page.locator(".kit-pages [aria-current=page]").innerText(), "3");
  });
  await check("bars tell the page its keys; slides that come later can be reached", async () => {
    await page.getByRole("group", { name: "Bars" }).focus(); await press("ArrowRight");
    assert.deepEqual(await said(), ["bar ArrowRight"]);
    const slides = page.getByRole("region", { name: "Slides" });
    assert.equal(await slides.getByRole("button", { name: "Next" }).isDisabled(), true);
    await tell("slides", 3); await pause(30);
    assert.equal(await slides.getByRole("button", { name: "Next" }).isDisabled(), false);
    assert.equal(await slides.getByRole("group", { name: "2 / 3" }).count(), 1);
  });
  await check("folds stay open when a title changes; one at a time also for the page's own folds", async () => {
    await page.getByText("Second fold").click(); await tell("tick"); await pause(30);
    assert.equal(await page.locator("#f2").evaluate(element => element.open), true);
    await page.getByText("Own one").click(); await page.getByText("Own two").click();
    await page.getByText("Own body one").waitFor({ state: "hidden" });
  });
  if (phone) await check("the side of an app on a phone keeps the page's attributes", async () => {
    await tell("side", true);
    assert.equal(await page.locator('dialog nav[data-mine="yes"]').count(), 1);
  });

  // Chat.
  const log = page.getByRole("log", { name: "Talk" });
  await check("older messages do not push the talk away, and a small step up is respected", async () => {
    await pause(60);
    await log.evaluate(element => { element.scrollTop -= 20; }); await pause(60); await tell("news", "New"); await pause(80);
    assert.ok(await log.evaluate(element => element.scrollHeight - element.scrollTop - element.clientHeight) > 15, "stays 20 px above the end");
    await log.evaluate(element => { element.scrollTop = 0; }); await pause(80);
    const top = () => log.getByText("Message 0", { exact: true }).evaluate(element => Math.round(element.getBoundingClientRect().top)), before = await top();
    await tell("older", 10); await pause(120);
    assert.ok(Math.abs(await top() - before) < 3, `${await top()} after ${before}`);
  });
  await check("words that still come are written into the same block, with the page's word for the state", async () => {
    const block = page.locator(".kit-step pre");
    await block.evaluate(element => { window.row = element; }); await tell("output", "a longer answer");
    assert.equal(await block.evaluate(element => element === window.row && element.textContent), "a longer answer");
    assert.equal(await page.getByRole("img", { name: "gotowe" }).count(), 2);
  });
  await check("code with numbered lines is copied as it is", async () => {
    await page.locator("#prose").getByRole("button", { name: "Copy" }).click();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), "one\ntwo");
  });
  await check("Enter that ends a composition does not send; a field that is off sends nothing", async () => {
    const write = page.getByRole("textbox", { name: "Write" });
    await write.focus(); await write.evaluate(element => element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true })));
    assert.deepEqual(await said(), []);
    await tell("busy", true); assert.equal(await button("Send").isDisabled(), true); await tell("busy", false);
  });

  // News.
  await check("a toast from before is above a window that opens later, and closing it gives the focus back", async () => {
    await page.evaluate(() => { window.toast("Earlier", { time: 0 }); window.toast("Later one", { time: 0 }); });
    await tell("open", "nested"); await pause(250);
    const close = page.locator(".kit-toaster .kit-toast", { hasText: "Later one" }).getByRole("button");
    await close.click(); await page.getByText("Later one").waitFor({ state: "detached" });
    assert.equal(await page.getByRole("dialog", { name: "Nested" }).isVisible(), true);
    await press("Escape"); await pause(200);
    assert.equal(await page.getByText("Earlier").isVisible(), true, "it outlives the window");
    await button("Other").focus(); await page.locator(".kit-toaster .kit-toast").getByRole("button").focus(); await press("Enter"); await pause(30);
    assert.equal(await focused(button("Other")), true);
  });
  await check("time goes on for the ones that wait, stands while the pointer is there, and the page hears of it", async () => {
    await page.mouse.move(1, 1);
    await page.evaluate(() => { for (const text of ["N1", "N2", "N3"]) window.toast(text); });
    assert.equal(await page.locator(".kit-toaster .kit-toast:not(.kit-leaving)").count(), 2); await pause(700);
    assert.equal(await page.locator(".kit-toaster .kit-toast").count(), 0);
    if (phone) return;
    await page.evaluate(() => window.toast("Held")); await page.getByText("Held").hover(); await pause(600);
    assert.equal(await page.getByText("Held").count(), 1); assert.ok((await said()).includes("over"));
    await page.mouse.move(1, 1); await pause(700); assert.equal(await page.getByText("Held").count(), 0);
  });
  assert.deepEqual(failed, []);
  console.log(`Edges: ${profile}: windows, panels, menus, lists, looks, records, chat and news passed`);
});
