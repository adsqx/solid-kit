//# button
import { KitButton } from "../../../src/button";
export default () => <KitButton onClick={() => console.log("saved")}>Save</KitButton>;
//# card
import { Card } from "../../../src/card";
export default () => <Card eyebrow="Workspace" title="Design review" hint="Updated just now." footer="2 comments">Feedback and next steps.</Card>;
//# dialog
import { createSignal } from "solid-js";
import { KitButton } from "../../../src/button";
import { Dialog } from "../../../src/dialog";
export default () => { const [open, setOpen] = createSignal(false); return <><KitButton onClick={() => setOpen(true)}>Open</KitButton>
  <Dialog open={open()} title="Workspace" description="Review your changes." closeLabel="Close" onClose={() => setOpen(false)}><p>Body</p></Dialog></>; };
//# select
import { createSignal } from "solid-js";
import { Select } from "../../../src/select";
const options = [{ value: "studio", label: "Studio" }, { value: "labs", label: "Labs" }, { value: "archive", label: "Archive" }];
export default () => { const [value, setValue] = createSignal<string | null>("studio"); return <Select label="Workspace" options={options} value={value()} onValueChange={setValue}/>; };
//# combobox
import { createSignal } from "solid-js";
import { Combobox } from "../../../src/select";
const options = [{ value: "studio", label: "Studio" }, { value: "labs", label: "Labs" }, { value: "archive", label: "Archive" }];
export default () => { const [value, setValue] = createSignal<string | null>("studio"); return <Combobox label="Workspace" options={options} value={value()} onValueChange={setValue}/>; };
//# tabs
import { Tabs, TabsList, TabsPanel, TabsTrigger } from "../../../src/tabs";
export default () => <Tabs defaultValue="a"><TabsList aria-label="Views"><TabsTrigger value="a">Overview</TabsTrigger><TabsTrigger value="b">Activity</TabsTrigger><TabsTrigger value="c">Settings</TabsTrigger></TabsList>
  <TabsPanel value="a">Overview panel</TabsPanel><TabsPanel value="b">Activity panel</TabsPanel><TabsPanel value="c">Settings panel</TabsPanel></Tabs>;
//# table
import { createSignal } from "solid-js";
import { DataTable } from "../../../src/window";
const rows = [{ id: "a", name: "Atlas", price: 12 }, { id: "b", name: "Beacon", price: 7 }, { id: "c", name: "Cedar", price: 31 }];
const columns = [{ id: "name", head: "Name", cell: (row: () => typeof rows[0]) => row().name, sort: (row: typeof rows[0]) => row.name }, { id: "price", head: "Price", cell: (row: () => typeof rows[0]) => row().price, sort: (row: typeof rows[0]) => row.price }];
export default () => { const [selected, setSelected] = createSignal<ReadonlySet<string>>(new Set()); return <DataTable label="Products" rows={rows} by={row => row.id} columns={columns} pageSize={10} selected={selected()} onSelectedChange={setSelected}/>; };
//# datepicker
import { createSignal } from "solid-js";
import { DatePicker } from "../../../src/calendar";
export default () => { const [day, setDay] = createSignal("2026-03-10"); return <DatePicker label="Date" lang="en-GB" value={day()} onValueChange={setDay}/>; };
