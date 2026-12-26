// The kit over what only Solid 2 has: data from an async memo under <Loading>, a window opened in an action, a toast after it.
import assert from "node:assert/strict";
import { focused, onEveryScreen } from "./browser.mjs";

const pl = [{ id: 1, name: "Gdynia", people: 240 }, { id: 2, name: "Kalisz", people: 95 }], se = [{ id: 2, name: "Kalmar", people: 41 }, { id: 3, name: "Lund", people: 94 }];
const named = list => list.map(({ id, name }) => ({ value: String(id), label: name }));

// The development build warns of what would not update, and a warning fails the test.
for (const mode of ["production", "development"]) { process.env.NODE_ENV = mode; await onEveryScreen("async.html", async page => {
  const button = (name, where = page) => where.getByRole("button", { name, exact: true }), table = page.getByRole("table"), names = () => table.locator("tbody td:nth-child(2)").allTextContents(), wait = label => page.locator(".kit-waiting").getByText(label, { exact: true });
  const answer = (about, value) => page.evaluate(async ([about, value]) => { window.answer(about, value); await new Promise(done => setTimeout(done)); }, [about, value]), waiting = () => page.evaluate(() => window.waiting());
  const country = page.getByRole("combobox", { name: "Country" }), city = page.getByRole("combobox", { name: "City" }), person = page.getByRole("combobox", { name: "Person" });
  const choose = async (control, option) => { await control.click(); await page.getByRole("option", { name: option, exact: true }).click(); };

  // Nothing has come yet: what waits says so, what does not wait is there.
  await country.waitFor();
  assert.equal(await table.count() + await city.count(), 0);
  assert.equal(await wait("Rows").count(), 1);
  await answer("rows pl", pl);
  assert.deepEqual(await names(), ["Gdynia", "Kalisz"]);
  assert.deepEqual([await wait("Rows").count(), await wait("Choices").count()], [0, 1], "each boundary for itself");
  await answer("cities pl", named(pl));

  // A table with late data is a table: sorting, choosing.
  await button("People").click();
  assert.deepEqual(await names(), ["Kalisz", "Gdynia"]);
  await page.getByRole("checkbox", { name: "Kalisz" }).click();
  await choose(city, "Gdynia");
  assert.equal(await city.textContent(), "Gdynia");

  // Another question: the old answer stays and says that it is old. Sorting needs the rows, so it waits for the new ones with them.
  await table.locator("tbody tr").first().evaluate(row => { window.kept = row; });
  await choose(country, "Sweden");
  assert.deepEqual(await waiting(), ["rows se", "cities se"]);
  assert.deepEqual(await names(), ["Kalisz", "Gdynia"]);
  assert.equal(await table.getAttribute("aria-busy"), "true", "the table is busy");
  await button("People").click();
  assert.deepEqual(await names(), ["Kalisz", "Gdynia"]);
  await answer("rows se", se); await answer("cities se", named(se));
  assert.equal(await country.textContent(), "Sweden");
  assert.deepEqual(await names(), ["Lund", "Kalmar"], "in the order asked for meanwhile");
  assert.equal(await table.getAttribute("aria-busy"), null);
  assert.equal(await table.locator("tbody tr").nth(1).evaluate(row => row === window.kept), true, "a row that both have keeps its element");
  assert.equal(await page.getByRole("checkbox", { name: "Kalmar" }).isChecked(), true);
  await city.click();
  assert.deepEqual(await page.getByRole("option").allTextContents(), ["Kalmar", "Lund"]);
  await page.keyboard.press("Escape");

  // A field that asks while one types: the words stay, the answer comes under them.
  await person.pressSequentially("an");
  assert.equal(await person.inputValue(), "an");
  assert.equal(await page.locator(".kit-choice-empty").textContent(), "…");
  assert.equal((await waiting()).at(-1), "found an");
  await answer("found an", [{ value: "a", label: "Anna" }]);
  await page.getByRole("option", { name: "Anna" }).click();
  assert.equal(await person.inputValue(), "Anna");
  for (const left of await waiting()) await answer(left, []);

  // A window opened in an action comes when the action ends, with everything a window does.
  const edit = button("Edit Kalmar"), dialog = page.getByRole("dialog"), notes = page.locator(".kit-toast strong");
  await edit.click();
  assert.deepEqual([await dialog.count(), await waiting()], [0, ["lock 2"]]);
  await answer("lock 2");
  await dialog.waitFor();
  assert.equal(await dialog.evaluate(node => node.matches(":modal") && node.contains(document.activeElement)), true, "the focus is inside");
  assert.deepEqual(await notes.allTextContents(), ["Yours"]);
  assert.equal(await dialog.locator(".kit-toast").count(), 1, "a toast can be reached from the window");
  await dialog.getByRole("textbox", { name: "Name" }).fill("Kiruna");
  await button("Save", dialog).click();
  assert.equal(await button("Save", dialog).getAttribute("aria-busy"), "true", "an optimistic write is seen at once");
  await answer("save Kiruna");
  assert.deepEqual(await waiting(), ["rows se"]);
  await answer("rows se", [{ ...se[0], name: "Kiruna" }, se[1]]);
  await dialog.waitFor({ state: "detached" });
  await page.getByText("Saved Kiruna").waitFor();
  assert.deepEqual(await notes.allTextContents(), ["Yours", "Written down", "Saved Kiruna"]);
  assert.deepEqual(await names(), ["Lund", "Kiruna"]);
  await page.waitForFunction(() => document.activeElement?.textContent.startsWith("Edit"));
  assert.equal(await focused(button("Edit Kiruna")), true, "the focus is back on the button that opened it");

  // What an action does not hold is not late: a toast of another click.
  await button("Edit Lund").click();
  await button("Beside").click();
  await page.locator(".kit-toast").getByText("Beside", { exact: true }).waitFor();
  assert.equal(await notes.last().textContent(), "Beside");
  await answer("lock 3");
  await dialog.waitFor();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "detached" });

  // What an action says is seen while it runs, and it does not hold back what a click says.
  await page.evaluate(() => window.hush());
  await page.waitForFunction(() => !document.querySelector(".kit-toast"));
  await button("Slow").click();
  await page.getByText("Begun", { exact: true }).waitFor();
  await button("Beside").click();
  await page.locator(".kit-toast").getByText("Beside", { exact: true }).waitFor();
  assert.deepEqual(await waiting(), ["slow"]);
  await answer("slow");
  assert.deepEqual(await notes.allTextContents(), ["Begun", "Beside", "Ended"]);

  // A refused question, and again.
  await choose(country, "Poland");
  await page.evaluate(() => window.refuse("rows pl")); await answer("cities pl", named(pl));
  await page.getByRole("alert").getByText("No connection").waitFor();
  await button("Again").click();
  await answer("rows pl", pl);
  await table.waitFor();
  assert.deepEqual(await names(), ["Gdynia", "Kalisz"]);
}); }
console.log("async: loading, waiting on old data, late choices, actions, toasts, refusal");
