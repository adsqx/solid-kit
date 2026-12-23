// The React arm: state in the list, records replaced and not changed, rows memoized and keyed.
import { memo, useState, type ComponentType, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { record } from "./data.js";

type Case = { default?: ComponentType<{ row: any }>; All?: ComponentType<{ rows: any[] }>; Frame?: ComponentType<{ children: ReactNode }> };

/** The page's data, made before the clock starts. */
export const records = (first: any[]) => first;

export function start(element: Case, host: HTMLElement, first: any[]) {
  const { All, Frame = ({ children }) => <div>{children}</div> } = element, One = element.default && memo(element.default), root = createRoot(host);
  let set!: (change: (rows: any[]) => any[]) => void;
  function List() {
    const [rows, change] = useState(first);
    set = change;
    return All ? <All rows={rows}/> : <Frame>{rows.map(row => <One key={row.id} row={row}/>)}</Frame>;
  }
  flushSync(() => root.render(<List/>));
  return {
    unmount: () => root.unmount(),
    update(changes: any[]) { flushSync(() => set(rows => { const next = rows.slice(); for (const row of changes) next[row.id] = row; return next; })); },
  };
}

/** For the sizes: one record. With no case it is the bare framework. */
export function show(element: Case) {
  const row = record(0), { default: One, All, Frame } = element, host = document.body.appendChild(document.createElement("div"));
  createRoot(host).render(All ? <All rows={[row]}/> : !One ? <p>{row.text}</p> : Frame ? <Frame><One row={row}/></Frame> : <One row={row}/>);
}
