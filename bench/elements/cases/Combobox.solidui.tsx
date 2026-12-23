import { Combobox, ComboboxContent, ComboboxControl, ComboboxInput, ComboboxItem, ComboboxItemIndicator, ComboboxItemLabel, ComboboxTrigger } from "~/registry/ui/combobox";
import { Label } from "~/registry/ui/label";
import { nothing, options } from "../page/data.js";
// The recipe opens from its button; a press on the field only puts the caret there.
export const trigger = "button";
export default (props: { row: any }) => <div class="grid gap-3"><Label>{props.row.name}</Label><Combobox options={options} optionValue="value" optionTextValue="label" optionLabel="label" value={options.find(item => item.value === props.row.pick)} onChange={nothing}
  itemComponent={item => <ComboboxItem item={item.item}><ComboboxItemLabel>{item.item.rawValue.label}</ComboboxItemLabel><ComboboxItemIndicator/></ComboboxItem>}>
  <ComboboxControl aria-label={props.row.name}><ComboboxInput/><ComboboxTrigger/></ComboboxControl><ComboboxContent/></Combobox></div>;
