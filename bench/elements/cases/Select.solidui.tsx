import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "~/registry/ui/select";
import { nothing, options } from "../page/data.js";
type Option = typeof options[number];
export default (props: { row: any }) => <Select options={options} optionValue="value" optionTextValue="label" value={options.find(item => item.value === props.row.pick)} onChange={nothing} itemComponent={item => <SelectItem item={item.item}>{item.item.rawValue.label}</SelectItem>}>
  <SelectLabel>{props.row.name}</SelectLabel><SelectTrigger><SelectValue<Option>>{state => state.selectedOption().label}</SelectValue></SelectTrigger><SelectContent/></Select>;
