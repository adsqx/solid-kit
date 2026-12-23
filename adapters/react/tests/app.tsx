import { useState } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { ActionMenu, Card, ChatInput, Combobox, DataTable, DatePicker, Dialog, KitButton, LineChart,
  MenuItem, Popover, Row, Select, SubMenu, Tabs, TabsList, TabsPanel, TabsTrigger, Toaster, toast, VirtualList } from "../index";
import "../../../src/tokens.css";

type Quote = { id: number; price: number };
const rows = Array.from({ length: 100_000 }, (_, id) => ({ id, price: id * 3 }));
const key = (item: Quote) => item.id;
const coins = [{ label: "Bitcoin", value: "BTC" }, { label: "Łódź", value: "lodz" }, { label: "Euro", value: "EUR", disabled: true }];
const points = rows.map(({ id, price }) => ({ time: id * 1000, value: id === 10_000 ? 1_000_000 : price }));
const row = ({ price }: Quote, index: number) => <Row title={index} value={price}/>;
let calls = 0;
const columns = [{ id: "p", head: "Price", sort: (item: Quote) => item.price, cell: (item: Quote) => {
  calls++;
  return <button type="button" data-row={item.id}>{item.price}</button>;
} }];
export function App() {
  const [dialog, open] = useState(false), [city, choose] = useState("BTC"), [many, pick] = useState<string[]>([]), [day, select] = useState("2026-05-04");
  const [message, set] = useState(""), [result, record] = useState("");
  return <Card style={{ maxWidth: 720 }}>
    <form>
      <Select label="Currency" name="currency" options={coins} value={city} onValueChange={choose}/>
      <Combobox label="City" name="city" options={coins} value={many} onValueChange={pick}/>
      <DatePicker label="Day" name="day" lang="en-GB" value={day} onValueChange={select}/>
    </form>
    <KitButton id="show" onClick={() => open(true)}>Show</KitButton>
    <Dialog open={dialog} onClose={() => open(false)} title="Modal">
      <Popover label="Nested" trigger={t => <KitButton id="nested" {...t}>Choose</KitButton>}>Details</Popover>
    </Dialog>
    <Toaster/>
    <ActionMenu label="Options"><MenuItem disabled>Skip</MenuItem><SubMenu label="Child">
      <MenuItem onSelect={() => toast("Toast received")}>Show toast</MenuItem>
    </SubMenu></ActionMenu>
    <Tabs defaultValue="x">
      <TabsList><TabsTrigger value="x">First</TabsTrigger><TabsTrigger disabled value="y">Inactive</TabsTrigger><TabsTrigger value="z">Last</TabsTrigger></TabsList>
      <TabsPanel value="x">A</TabsPanel><TabsPanel value="z">B</TabsPanel>
    </Tabs>
    <ChatInput label="Compose" value={message} onInput={set} onSend={record}/><output>{result}</output>
    <LineChart label="Price" points={points} format={String}/>
    <VirtualList of={rows} by={key} label="Instruments" size={40} height="240px">{row}</VirtualList>
  </Card>;
}

let root: Root;
let data = rows.slice(0, 1000);
function commit() {
  flushSync(() => root.render(<DataTable label="Quotes" rows={data} columns={columns} by={key}/>));
}
function bench(full: boolean) {
  const changes = [], sorts = [];
  commit();
  const first = document.querySelector<HTMLElement>("[data-row='0']")!;
  first.focus();
  for (let i = 0; i < (full ? 50 : 2); i++) {
    data = data.slice();
    data[2] = { ...data[2]!, price: -i };
    calls = 0;
    const start = performance.now();
    commit();
    if (calls !== 1) throw Error("changed cell count " + calls);
    const mid = performance.now();
    data = data.slice().reverse();
    commit();
    if (calls !== 1) throw Error("reordering recalculated cells");
    if (document.activeElement !== first) throw Error("lost keyed focus");
    if (i >= 10) { changes.push(mid - start); sorts.push(performance.now() - mid); }
  }
  const stats = (times: number[]) => {
    times.sort((a, b) => a - b);
    return { median: times[20], p95: times[37] };
  };
  return { oneChangedPrice: stats(changes), reversed: stats(sorts) };
}

export function start() {
  Object.assign(window, { bench });
  root = hydrateRoot(document.querySelector("main")!, <App/>, {
    onRecoverableError: error => { throw error; },
  });
}
