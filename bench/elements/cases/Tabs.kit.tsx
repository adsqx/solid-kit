import { For } from "solid-js";
import { Tabs, TabsList, TabsPanel, TabsTrigger } from "@adsq/solid-kit";
import { few, nothing } from "../page/data.js";
export default (props: { row: any }) => <Tabs value={props.row.pick} onValueChange={nothing}>
  <TabsList><For each={few}>{tab => <TabsTrigger value={tab.value}>{tab.label}</TabsTrigger>}</For></TabsList>
  <For each={few}>{tab => <TabsPanel value={tab.value}>{tab.label}: {props.row.text}</TabsPanel>}</For></Tabs>;
