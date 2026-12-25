//# dialog
import { Dialog } from "radix-ui";
export default () => <Dialog.Root><Dialog.Trigger>Open</Dialog.Trigger><Dialog.Portal><Dialog.Overlay/><Dialog.Content><Dialog.Title>Workspace</Dialog.Title><Dialog.Description>Review your changes.</Dialog.Description><p>Body</p><Dialog.Close>Close</Dialog.Close></Dialog.Content></Dialog.Portal></Dialog.Root>;
//# select
import { Select } from "radix-ui";
export default () => <label>Workspace<Select.Root defaultValue="studio"><Select.Trigger><Select.Value/></Select.Trigger><Select.Portal><Select.Content><Select.Viewport>
  {["studio", "labs", "archive"].map(value => <Select.Item key={value} value={value}><Select.ItemText>{value}</Select.ItemText><Select.ItemIndicator>✓</Select.ItemIndicator></Select.Item>)}</Select.Viewport></Select.Content></Select.Portal></Select.Root></label>;
//# tabs
import { Tabs } from "radix-ui";
export default () => <Tabs.Root defaultValue="a"><Tabs.List aria-label="Views"><Tabs.Trigger value="a">Overview</Tabs.Trigger><Tabs.Trigger value="b">Activity</Tabs.Trigger><Tabs.Trigger value="c">Settings</Tabs.Trigger></Tabs.List>
  <Tabs.Content value="a">Overview panel</Tabs.Content><Tabs.Content value="b">Activity panel</Tabs.Content><Tabs.Content value="c">Settings panel</Tabs.Content></Tabs.Root>;
