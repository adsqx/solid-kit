//# button
import { Button } from "react-aria-components";
export default () => <Button onPress={() => console.log("saved")}>Save</Button>;
//# dialog
import { Button, Dialog, DialogTrigger, Heading, Modal, ModalOverlay } from "react-aria-components";
export default () => <DialogTrigger><Button>Open</Button><ModalOverlay isDismissable><Modal><Dialog>{({ close }) => <><Heading slot="title">Workspace</Heading><p>Review your changes.</p><p>Body</p><Button onPress={close}>Close</Button></>}</Dialog></Modal></ModalOverlay></DialogTrigger>;
//# select
import { Button, Label, ListBox, ListBoxItem, Popover, Select, SelectValue } from "react-aria-components";
export default () => <Select defaultSelectedKey="studio"><Label>Workspace</Label><Button><SelectValue/></Button><Popover><ListBox><ListBoxItem id="studio">Studio</ListBoxItem><ListBoxItem id="labs">Labs</ListBoxItem><ListBoxItem id="archive">Archive</ListBoxItem></ListBox></Popover></Select>;
//# combobox
import { Button, ComboBox, Input, Label, ListBox, ListBoxItem, Popover } from "react-aria-components";
export default () => <ComboBox defaultSelectedKey="studio"><Label>Workspace</Label><Input/><Button>▾</Button><Popover><ListBox><ListBoxItem id="studio">Studio</ListBoxItem><ListBoxItem id="labs">Labs</ListBoxItem><ListBoxItem id="archive">Archive</ListBoxItem></ListBox></Popover></ComboBox>;
//# tabs
import { Tab, TabList, TabPanel, Tabs } from "react-aria-components";
export default () => <Tabs><TabList aria-label="Views"><Tab id="a">Overview</Tab><Tab id="b">Activity</Tab><Tab id="c">Settings</Tab></TabList><TabPanel id="a">Overview panel</TabPanel><TabPanel id="b">Activity panel</TabPanel><TabPanel id="c">Settings panel</TabPanel></Tabs>;
//# table
import { useState } from "react";
import { Cell, Checkbox, Column, Row, Table, TableBody, TableHeader, type SortDescriptor, Button } from "react-aria-components";
const rows = [{ id: "a", name: "Atlas", price: 12 }, { id: "b", name: "Beacon", price: 7 }, { id: "c", name: "Cedar", price: 31 }];
export default () => {
  const [sort, setSort] = useState<SortDescriptor>({ column: "name", direction: "ascending" }), [page, setPage] = useState(0);
  const sorted = [...rows].sort((a, b) => (a[sort.column as "name"] > b[sort.column as "name"] ? 1 : -1) * (sort.direction === "ascending" ? 1 : -1));
  return <><Table aria-label="Products" selectionMode="multiple" sortDescriptor={sort} onSortChange={setSort}><TableHeader><Column><Checkbox slot="selection">☐</Checkbox></Column><Column id="name" isRowHeader allowsSorting>Name</Column><Column id="price" allowsSorting>Price</Column></TableHeader>
    <TableBody>{sorted.slice(page * 10, page * 10 + 10).map(row => <Row key={row.id} id={row.id}><Cell><Checkbox slot="selection">☐</Checkbox></Cell><Cell>{row.name}</Cell><Cell>{row.price}</Cell></Row>)}</TableBody></Table>
    <nav aria-label="Pages"><Button isDisabled={!page} onPress={() => setPage(page - 1)}>‹</Button><Button isDisabled={(page + 1) * 10 >= rows.length} onPress={() => setPage(page + 1)}>›</Button></nav></>;
};
//# datepicker
import { Button, Calendar, CalendarCell, CalendarGrid, DateInput, DatePicker, DateSegment, Dialog, Group, Heading, Label, Popover } from "react-aria-components";
import { parseDate } from "@internationalized/date";
export default () => <DatePicker defaultValue={parseDate("2026-03-10")}><Label>Date</Label><Group><DateInput>{segment => <DateSegment segment={segment}/>}</DateInput><Button>▾</Button></Group>
  <Popover><Dialog><Calendar><header><Button slot="previous">‹</Button><Heading/><Button slot="next">›</Button></header><CalendarGrid>{date => <CalendarCell date={date}/>}</CalendarGrid></Calendar></Dialog></Popover></DatePicker>;
