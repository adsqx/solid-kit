//# button
import { KitButton } from "../../../adapters/react/button";
export default () => <KitButton onClick={() => console.log("saved")}>Save</KitButton>;
//# card
import { Card } from "../../../adapters/react/card";
export default () => <Card eyebrow="Workspace" title="Design review" hint="Updated just now." footer="2 comments">Feedback and next steps.</Card>;
//# dialog
import { useState } from "react";
import { KitButton } from "../../../adapters/react/button";
import { Dialog } from "../../../adapters/react/dialog";
export default () => { const [open, setOpen] = useState(false); return <><KitButton onClick={() => setOpen(true)}>Open</KitButton>
  <Dialog open={open} title="Workspace" description="Review your changes." closeLabel="Close" onClose={() => setOpen(false)}><p>Body</p></Dialog></>; };
//# select
import { useState } from "react";
import { Select } from "../../../adapters/react/select";
const options = [{ value: "studio", label: "Studio" }, { value: "labs", label: "Labs" }, { value: "archive", label: "Archive" }];
export default () => { const [value, setValue] = useState<string | null>("studio"); return <Select label="Workspace" options={options} value={value} onValueChange={setValue}/>; };
//# combobox
import { useState } from "react";
import { Combobox } from "../../../adapters/react/select";
const options = [{ value: "studio", label: "Studio" }, { value: "labs", label: "Labs" }, { value: "archive", label: "Archive" }];
export default () => { const [value, setValue] = useState<string | null>("studio"); return <Combobox label="Workspace" options={options} value={value} onValueChange={setValue}/>; };
//# tabs
import { Tabs, TabsList, TabsPanel, TabsTrigger } from "../../../adapters/react/tabs";
export default () => <Tabs defaultValue="a"><TabsList aria-label="Views"><TabsTrigger value="a">Overview</TabsTrigger><TabsTrigger value="b">Activity</TabsTrigger><TabsTrigger value="c">Settings</TabsTrigger></TabsList>
  <TabsPanel value="a">Overview panel</TabsPanel><TabsPanel value="b">Activity panel</TabsPanel><TabsPanel value="c">Settings panel</TabsPanel></Tabs>;
//# table
import { useState } from "react";
import { DataTable } from "../../../adapters/react/window";
const rows = [{ id: "a", name: "Atlas", price: 12 }, { id: "b", name: "Beacon", price: 7 }, { id: "c", name: "Cedar", price: 31 }];
const columns = [{ id: "name", head: "Name", cell: (row: typeof rows[0]) => row.name, sort: (row: typeof rows[0]) => row.name }, { id: "price", head: "Price", cell: (row: typeof rows[0]) => row.price, sort: (row: typeof rows[0]) => row.price }];
export default () => { const [selected, setSelected] = useState<ReadonlySet<string | number>>(new Set()); return <DataTable label="Products" rows={rows} by={row => row.id} columns={columns} pageSize={10} selected={selected} onSelectedChange={setSelected}/>; };
//# datepicker
import { useState } from "react";
import { DatePicker } from "../../../adapters/react/calendar";
export default () => { const [day, setDay] = useState("2026-03-10"); return <DatePicker label="Date" lang="en-GB" value={day} onValueChange={setDay}/>; };
