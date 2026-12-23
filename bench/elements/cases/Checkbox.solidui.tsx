import { Checkbox } from "~/registry/ui/checkbox";
import { Label } from "~/registry/ui/label";
import { nothing } from "../page/data.js";
export default (props: { row: any }) => <div class="flex items-start space-x-2"><Checkbox id={"check" + props.row.id} checked={props.row.on} onChange={nothing}/><Label for={"check" + props.row.id + "-input"}>{props.row.text}</Label></div>;
