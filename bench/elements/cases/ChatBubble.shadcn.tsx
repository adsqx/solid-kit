import { Bubble, BubbleContent } from "@/registry/new-york-v4/ui/bubble";
import { Message, MessageContent, MessageGroup, MessageHeader } from "@/registry/new-york-v4/ui/message";
import { words } from "../page/data.js";
export const Frame = ({ children }: { children: any }) => <div role="log" aria-label="Talk" tabIndex={0} style={{ height: 600, overflow: "auto" }}><MessageGroup>{children}</MessageGroup></div>;
export default ({ row }: { row: any }) => { const align = row.id % 2 ? "end" : "start"; return <Message align={align}><MessageContent><MessageHeader>{row.name}<small>{row.note}</small></MessageHeader><Bubble align={align} variant={row.id % 2 ? "tinted" : "outline"}><BubbleContent>{row.text}. {words}</BubbleContent></Bubble></MessageContent></Message>; };
