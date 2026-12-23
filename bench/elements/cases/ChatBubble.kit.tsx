import { Bubble, ChatLog } from "@adsq/solid-kit";
import { words } from "../page/data.js";
export const note = "content-visibility: messages out of view are skipped, those in view are laid out after the clock of mount has stopped; the layout metric has them";
export const Frame = (props: { children: any }) => <ChatLog label="Talk" style={{ height: "600px" }}>{props.children}</ChatLog>;
export default (props: { row: any }) => <Bubble from={props.row.id % 2 ? "me" : "them"} author={props.row.name} time={props.row.note}>{props.row.text}. {words}</Bubble>;
