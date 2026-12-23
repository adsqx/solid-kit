import { For } from "solid-js";
import { RadioGroup, RadioGroupItem, RadioGroupItemLabel } from "~/registry/ui/radio-group";
import { few, nothing } from "../page/data.js";
export default (props: { row: any }) => <RadioGroup aria-label={props.row.name} value={props.row.pick} onChange={nothing}><For each={few}>{option =>
  <RadioGroupItem value={option.value}><RadioGroupItemLabel>{option.label}</RadioGroupItemLabel></RadioGroupItem>}</For></RadioGroup>;
