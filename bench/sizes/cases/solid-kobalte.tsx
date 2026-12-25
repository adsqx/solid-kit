//# button
import { Button } from "@kobalte/core/button";
export default () => <Button onClick={() => console.log("saved")}>Save</Button>;
//# dialog
import { Dialog } from "@kobalte/core/dialog";
export default () => <Dialog><Dialog.Trigger>Open</Dialog.Trigger><Dialog.Portal><Dialog.Overlay/><Dialog.Content><Dialog.Title>Workspace</Dialog.Title><Dialog.Description>Review your changes.</Dialog.Description><p>Body</p><Dialog.CloseButton>Close</Dialog.CloseButton></Dialog.Content></Dialog.Portal></Dialog>;
//# select
import { Select } from "@kobalte/core/select";
const options = ["Studio", "Labs", "Archive"];
export default () => <Select options={options} defaultValue="Studio" itemComponent={props => <Select.Item item={props.item}><Select.ItemLabel>{props.item.rawValue}</Select.ItemLabel></Select.Item>}>
  <Select.Label>Workspace</Select.Label><Select.Trigger><Select.Value<string>>{state => state.selectedOption()}</Select.Value></Select.Trigger><Select.Portal><Select.Content><Select.Listbox/></Select.Content></Select.Portal></Select>;
//# combobox
import { Combobox } from "@kobalte/core/combobox";
const options = ["Studio", "Labs", "Archive"];
export default () => <Combobox options={options} defaultValue="Studio" itemComponent={props => <Combobox.Item item={props.item}><Combobox.ItemLabel>{props.item.rawValue}</Combobox.ItemLabel></Combobox.Item>}>
  <Combobox.Label>Workspace</Combobox.Label><Combobox.Control><Combobox.Input/><Combobox.Trigger>▾</Combobox.Trigger></Combobox.Control><Combobox.Portal><Combobox.Content><Combobox.Listbox/></Combobox.Content></Combobox.Portal></Combobox>;
//# tabs
import { Tabs } from "@kobalte/core/tabs";
export default () => <Tabs defaultValue="a"><Tabs.List aria-label="Views"><Tabs.Trigger value="a">Overview</Tabs.Trigger><Tabs.Trigger value="b">Activity</Tabs.Trigger><Tabs.Trigger value="c">Settings</Tabs.Trigger></Tabs.List>
  <Tabs.Content value="a">Overview panel</Tabs.Content><Tabs.Content value="b">Activity panel</Tabs.Content><Tabs.Content value="c">Settings panel</Tabs.Content></Tabs>;
