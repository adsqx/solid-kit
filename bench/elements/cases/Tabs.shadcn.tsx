import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/new-york-v4/ui/tabs";
import { few, nothing } from "../page/data.js";
export default ({ row }: { row: any }) => <Tabs value={row.pick} onValueChange={nothing}>
  <TabsList>{few.map(tab => <TabsTrigger key={tab.value} value={tab.value}>{tab.label}</TabsTrigger>)}</TabsList>
  {few.map(tab => <TabsContent key={tab.value} value={tab.value}>{tab.label}: {row.text}</TabsContent>)}</Tabs>;
