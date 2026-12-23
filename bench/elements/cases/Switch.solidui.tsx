import { Switch, SwitchControl, SwitchLabel, SwitchThumb } from "~/registry/ui/switch";
import { nothing } from "../page/data.js";
export default (props: { row: any }) => <Switch class="flex items-center space-x-2" checked={props.row.on} onChange={nothing}><SwitchControl><SwitchThumb/></SwitchControl><SwitchLabel>{props.row.text}</SwitchLabel></Switch>;
