import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "~/registry/ui/accordion";
import { words } from "../page/data.js";
export default (props: { row: any }) => <Accordion collapsible defaultValue={["first"]}>
  <AccordionItem value="first"><AccordionTrigger>{props.row.text}</AccordionTrigger><AccordionContent>{words}</AccordionContent></AccordionItem>
  <AccordionItem value="second"><AccordionTrigger>Second</AccordionTrigger><AccordionContent>{words}</AccordionContent></AccordionItem>
  <AccordionItem value="third"><AccordionTrigger>Third</AccordionTrigger><AccordionContent>{words}</AccordionContent></AccordionItem></Accordion>;
