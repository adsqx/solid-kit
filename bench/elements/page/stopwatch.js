// Runs in the page: mounts the instances, changes some, opens one, takes them away, and checks after each step that the page
// really shows what it should. The clock counts work, never waiting.
import { record } from "./data.js";

const now = () => performance.now(), body = document.body;
const layout = () => body.offsetHeight;
const plain = text => text.replace(/\s+/g, "");

// Nothing moves while the clock runs: a skeleton that pulses would be in every number, and a panel that fades out would not close.
const still = document.createElement("style");
still.textContent = "*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}";
document.head.append(still);
const probe = document.createElement("i");
probe.style.cssText = "position:fixed;width:1px;height:1px;visibility:hidden";
body.append(probe);

/** Microtasks and put-off tasks, until there are no more. All of it happens in one go, so no frame gets in between. */
async function settle() {
  for (let round = 0; round < 200; round++) {
    for (let deep = 0; deep < 8; deep++) await null;
    if (!runTasks()) return;
  }
  throw Error("the page never settles");
}

/** Two frames: whatever the first one was asked to do has happened. */
const frames = () => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
/** Out of the frame that is being made now, into a task of its own. */
const fresh = () => new Promise(done => { const { port1, port2 } = new MessageChannel(); port1.onmessage = done; port2.postMessage(0); });

// A frame has work of its own that is the same for everybody. Only what runs between the first callback of its kind (made here,
// before any library could) and the last one (made after the action) belongs to the element.
let frame, sized;
const opener = new ResizeObserver(() => { sized = now(); });
const since = async stamp => { if (!stamp) throw Error("a frame without a beginning"); await settle(); layout(); return now() - stamp; };

/** `script`: what an action runs at once. `all`: with the style and layout it causes, and with what it left for the next
 * frame (animation frames, observers) and the layout that needs. */
async function cost(act) {
  await fresh();
  globalThis.gc?.();
  layout();
  frame = sized = undefined;
  opener.unobserve(probe); opener.observe(probe);
  requestAnimationFrame(() => { frame = now(); });
  const begin = now();
  act();
  await settle();
  const script = now() - begin;
  layout();
  const all = now() - begin;
  const rest = await new Promise((done, fail) => {
    let drawn;
    requestAnimationFrame(() => { drawn = since(frame); drawn.catch(fail); });
    const last = new ResizeObserver(() => { last.disconnect(); Promise.all([drawn, since(sized)]).then(([one, two]) => done(one + two), fail); });
    last.observe(probe);
  });
  return { script, all: all + rest };
}

const seen = () => plain(body.innerText);
const send = (target, Kind, type, given) => target.dispatchEvent(new Kind(type, { bubbles: true, cancelable: true, composed: true, view: window, ...given }));
function mouse(target) {
  const box = target.getBoundingClientRect(), at = { clientX: box.x + box.width / 2, clientY: box.y + box.height / 2, button: 0, detail: 1 };
  return { at, pointer: { ...at, pointerId: 1, pointerType: "mouse", isPrimary: true } };
}
// The events a mouse makes, in their order. The box is read before the clock starts.
const acts = {
  press(target) {
    const { at, pointer } = mouse(target);
    return () => {
      send(target, PointerEvent, "pointerdown", { ...pointer, buttons: 1 });
      if (send(target, MouseEvent, "mousedown", { ...at, buttons: 1 })) target.focus({ preventScroll: true });
      send(target, PointerEvent, "pointerup", pointer); send(target, MouseEvent, "mouseup", at); send(target, PointerEvent, "click", pointer);
    };
  },
  hover(target) {
    const { at, pointer } = mouse(target);
    return () => {
      send(target, PointerEvent, "pointerover", pointer); send(target, PointerEvent, "pointerenter", { ...pointer, bubbles: false });
      send(target, MouseEvent, "mouseover", at); send(target, MouseEvent, "mouseenter", { ...at, bubbles: false });
      send(target, PointerEvent, "pointermove", pointer); send(target, MouseEvent, "mousemove", at);
    };
  },
  /** Escape goes to what has the focus, or to the trigger. */
  escape: target => () => { send(document.activeElement === body ? target : document.activeElement, KeyboardEvent, "keydown", { key: "Escape", code: "Escape" }); },
  /** The button named Close of the open window. */
  button() {
    const close = [...document.querySelectorAll("dialog button,[role=dialog] button")].find(button => [button.ariaLabel, button.textContent].some(name => name?.trim() === "Close"));
    if (!close) throw Error("the open window has no Close button");
    return acts.press(close);
  },
};

export function stopwatch(element, { records, start }, about) {
  const { count: usual = 500, shows = row => row.text, reads = node => node.textContent, opens } = about, partial = element.partial ?? 0;
  const make = count => Array.from({ length: count }, (_, id) => record(id));

  /** The element of each instance: what `about.items` finds, or the children of the first box with more than one child. */
  function items(host) {
    if (about.items) return [...host.querySelectorAll(about.items)];
    let box = host;
    while (box.childElementCount === 1) box = box.firstElementChild;
    return [...box.children];
  }
  function check(host, rows, when) {
    const nodes = items(host);
    if (partial ? nodes.length < Math.min(partial, rows.length) : nodes.length !== rows.length) throw Error(`${when}: ${nodes.length} instances on the page, ${rows.length} wanted`);
    nodes.forEach((node, at) => {
      const want = plain(String(shows(rows[at]))), got = plain(String(reads(node)));
      if (want !== got) throw Error(`${when}: instance ${at} shows "${got.slice(0, 160)}", not "${want.slice(0, 160)}"`);
    });
    return nodes;
  }
  function count(host) { let nodes = 0; const walk = document.createTreeWalker(host, NodeFilter.SHOW_ALL); while (walk.nextNode()) nodes++; return nodes; }

  async function sample({ count: wanted = usual, turn = 0 } = {}) {
    if (wanted < 2) throw Error("--count needs at least 2");
    const rows = make(wanted), host = document.createElement("main"), result = {};
    let list;
    body.prepend(host);
    const first = records(rows);
    const mount = await cost(() => { list = start(element, host, first); });
    result.mount = mount.all; result.script = mount.script;
    check(host, rows, "after mount");
    result.nodes = count(host) / wanted;

    const changes = rows.filter(row => row.id % 10 === 0).map(row => record(row.id, 1));
    result.update = (await cost(() => list.update(changes))).all;
    for (const row of changes) rows[row.id] = row;
    const nodes = check(host, rows, "after update");

    if (opens) {
      const at = turn * 37 % wanted, trigger = nodes[at].matches(element.trigger ?? opens.trigger) ? nodes[at] : nodes[at].querySelector(element.trigger ?? opens.trigger), text = plain(opens.shows(rows[at]));
      // The scroll event comes with the next frame, and a tooltip closes when its trigger scrolls. So it has to be over first.
      trigger.scrollIntoView({ block: "center" });
      await frames();
      if (seen().includes(text)) throw Error(`"${text}" is on the page before it was opened`);
      result.open = (await cost(acts[opens.by](trigger))).all;
      if (!seen().includes(text)) throw Error(`it did not open: "${text}" is not on the page`);
      result.close = (await cost(acts[opens.closes](trigger))).all;
      if (seen().includes(text)) throw Error(`it did not close: "${text}" is still on the page`);
    }
    result.unmount = (await cost(() => list.unmount())).all;
    if (host.childElementCount) throw Error("something stayed after unmount");
    host.remove();
    return result;
  }

  // For the heap: the records are there before the first reading, so only what the components keep comes between the two.
  let held;
  return {
    sample, usual, idle: () => cost(() => {}), note: element.note ?? "",
    prepare(wanted = usual) { held = { rows: records(make(wanted)), host: body.appendChild(document.createElement("main")) }; },
    async hold() { held.list = start(element, held.host, held.rows); await settle(); layout(); await frames(); },
    drop() { held.list.unmount(); held.host.remove(); held = undefined; },
  };
}
