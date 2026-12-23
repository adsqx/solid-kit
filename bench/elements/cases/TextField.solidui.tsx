import { TextField, TextFieldInput, TextFieldLabel } from "~/registry/ui/text-field";
import { nothing } from "../page/data.js";
export default (props: { row: any }) => <TextField value={props.row.text} onChange={nothing}><TextFieldLabel>{props.row.name}</TextFieldLabel><TextFieldInput type="text"/></TextField>;
