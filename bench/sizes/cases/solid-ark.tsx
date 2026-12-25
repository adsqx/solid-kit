//# datepicker
import { DatePicker, parseDate } from "@ark-ui/solid/date-picker";
import { Index } from "solid-js";
export default () => <DatePicker.Root locale="en-GB" defaultValue={[parseDate("2026-03-10")]}>
  <DatePicker.Label>Date</DatePicker.Label><DatePicker.Control><DatePicker.Input/><DatePicker.Trigger>Open</DatePicker.Trigger></DatePicker.Control>
  <DatePicker.Positioner><DatePicker.Content><DatePicker.View view="day"><DatePicker.Context>{api => <>
    <DatePicker.ViewControl><DatePicker.PrevTrigger>‹</DatePicker.PrevTrigger><DatePicker.ViewTrigger><DatePicker.RangeText/></DatePicker.ViewTrigger><DatePicker.NextTrigger>›</DatePicker.NextTrigger></DatePicker.ViewControl>
    <DatePicker.Table><DatePicker.TableHead><DatePicker.TableRow><Index each={api().weekDays}>{day => <DatePicker.TableHeader>{day().short}</DatePicker.TableHeader>}</Index></DatePicker.TableRow></DatePicker.TableHead>
      <DatePicker.TableBody><Index each={api().weeks}>{week => <DatePicker.TableRow><Index each={week()}>{day => <DatePicker.TableCell value={day()}><DatePicker.TableCellTrigger>{day().day}</DatePicker.TableCellTrigger></DatePicker.TableCell>}</Index></DatePicker.TableRow>}</Index></DatePicker.TableBody></DatePicker.Table></>}</DatePicker.Context></DatePicker.View></DatePicker.Content></DatePicker.Positioner>
</DatePicker.Root>;
