import { For } from "solid-js";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/registry/ui/tabs";
import { few, nothing } from "../page/data.js";
export default (props: { row: any }) => <Tabs value={props.row.pick} onChange={nothing}>
  <TabsList><For each={few}>{tab => <TabsTrigger value={tab.value}>{tab.label}</TabsTrigger>}</For></TabsList>
  <For each={few}>{tab => <TabsContent value={tab.value}>{tab.label}: {props.row.text}</TabsContent>}</For></Tabs>;
