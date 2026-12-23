import { KitButton, Tooltip } from "@adsq/solid-kit";
export default (props: { row: any }) => <Tooltip delay={0} text={props.row.about}><KitButton>{props.row.text}</KitButton></Tooltip>;
