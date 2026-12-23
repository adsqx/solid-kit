import { KitButton, Popover } from "@adsq/solid-kit";
import { words } from "../page/data.js";
export default (props: { row: any }) => <Popover label={props.row.name} trigger={trigger => <KitButton {...trigger}>{props.row.text}</KitButton>}><p>{props.row.about}</p><p>{words}</p></Popover>;
