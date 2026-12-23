import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/registry/new-york-v4/ui/accordion";
import { words } from "../page/data.js";
export default ({ row }: { row: any }) => <Accordion type="single" collapsible defaultValue="first">
  <AccordionItem value="first"><AccordionTrigger>{row.text}</AccordionTrigger><AccordionContent>{words}</AccordionContent></AccordionItem>
  <AccordionItem value="second"><AccordionTrigger>Second</AccordionTrigger><AccordionContent>{words}</AccordionContent></AccordionItem>
  <AccordionItem value="third"><AccordionTrigger>Third</AccordionTrigger><AccordionContent>{words}</AccordionContent></AccordionItem></Accordion>;
