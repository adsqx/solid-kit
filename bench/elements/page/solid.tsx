// The Solid arms (kit, html, solidui) hold the same data: one signal for each record, the lightest live record there is.
import { For, batch, createSignal, type JSX } from "solid-js";
import { render } from "solid-js/web";
import { moving, record } from "./data.js";

type Case = { default?: (props: { row: any }) => JSX.Element; All?: (props: { rows: any[] }) => JSX.Element; Frame?: (props: { children: JSX.Element }) => JSX.Element };

class Live {
  now; set;
  constructor(first: any) { Object.assign(this, { id: first.id, name: first.name, note: first.note, about: first.about }); [this.now, this.set] = createSignal(first); }
}
for (const field of Object.keys(moving(0))) Object.defineProperty(Live.prototype, field, { get(this: Live) { return this.now()[field]; } });

/** The page's data, made before the clock starts. */
export const records = (first: any[]) => first.map(row => new Live(row));

export function start(element: Case, host: HTMLElement, rows: any[]) {
  const One = element.default!, Frame = element.Frame ?? (props => <div>{props.children}</div>);
  const unmount = render(() => element.All ? <element.All rows={rows}/> : <Frame><For each={rows}>{row => <One row={row}/>}</For></Frame>, host);
  return { unmount, update(changes: any[]) { batch(() => { for (const row of changes) rows[row.id]!.set(row); }); } };
}

/** For the sizes: one record, no signals. With no case it is the bare framework. */
export function show(element: Case) {
  const row = record(0), One = element.default;
  render(() => element.All ? <element.All rows={[row]}/> : !One ? <p>{row.text}</p> : element.Frame ? <element.Frame><One row={row}/></element.Frame> : <One row={row}/>, document.body);
}
