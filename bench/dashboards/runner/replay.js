import { seed, list, tick, rankStep } from "./data.js";

const arms = {
  solid: "Kit · RankedTable",
  "solid-for": "Kit · For",
  svelte: "Svelte",
  solidui: "SolidUI",
  react: "React / shadcn",
};
const get = selector => document.querySelector(selector);
const frame = get("iframe"), choice = get("#arm"), start = get("#run"), status = get("output");
const paint = () => new Promise(resolve => requestAnimationFrame(resolve));
for (const [key, name] of Object.entries(arms)) choice.add(new Option(name, key));
const url = () => "./" + choice.value + "/?replay=rank";
choice.onchange = () => { frame.src = url(); };
choice.onchange();

async function replay() {
  const end = performance.now() + 15000;
  await new Promise(resolve => { frame.onload = resolve; frame.src = url(); });
  const doc = frame.contentDocument;
  while (!doc.querySelector("tbody tr")) {
    if (performance.now() > end) throw new Error("Dashboard failed to start");
    await paint();
  }
  const action = name => [...doc.querySelectorAll("button")].find(button => button.textContent.trim() === name);
  action("Sort by units").click();
  await paint(); await paint();
  const update = action("Update values"), body = doc.querySelector("tbody");
  const button = body.querySelector('tr[data-id="85"] button');
  const times = [];
  let records = seed, losses = 0, blurs = 0, moves = 0;
  button.focus({ preventScroll: true });
  button.onblur = () => blurs++;
  const observer = new MutationObserver(changes => {
    for (const change of changes) for (const node of change.addedNodes) if (node.nodeName === "TR") moves++;
  });
  observer.observe(body, { childList: true });
  try {
    let last = await paint();
    for (let i = 0; i < 32; i++) {
      update.click();
      const now = await paint();
      times.push(now - last);
      last = now;
      records = tick(records, rankStep(i));
      const goal = list(records, "", "analytics", true);
      const rows = [...body.rows];
      if (rows.length !== goal.length || rows.some((row,j) =>
        Number(row.dataset.id) !== goal[j].id || Number(row.cells[1].textContent) !== goal[j].value))
        throw new Error("Wrong order or value at update " + (i + 1));
      if (button !== body.querySelector('tr[data-id="85"] button')) throw new Error("Row was replaced");
      if (doc.activeElement !== button) { losses++; button.focus({ preventScroll: true }); }
    }
  } finally { observer.disconnect(); button.onblur = null; }
  const line = get("tbody").insertRow(0);
  times.sort((a,b) => a-b);
  for (const value of [arms[choice.value], moves, times[30].toFixed(1) + " ms", losses, blurs]) {
    line.insertCell().textContent = String(value);
  }
  status.textContent = "Verified 7,680 row states. Original button retained.";
}

start.onclick = async () => {
  choice.disabled = start.disabled = true;
  status.textContent = "Replaying…";
  try { await replay(); }
  catch (error) { status.textContent = error.message; }
  finally { choice.disabled = start.disabled = false; }
};
