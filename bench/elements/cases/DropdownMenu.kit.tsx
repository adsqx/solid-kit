import { ActionMenu } from "@adsq/solid-kit";
import { actions } from "../page/data.js";
export default (props: { row: any }) => <ActionMenu label={props.row.text} actions={actions}/>;
