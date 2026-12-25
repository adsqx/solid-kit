//# datepicker
import { useState } from "react";
import { DayPicker } from "react-day-picker";
import { Popover } from "radix-ui";
export default () => { const [day, setDay] = useState<Date | undefined>(new Date(2026, 2, 10)); const [open, setOpen] = useState(false);
  return <Popover.Root open={open} onOpenChange={setOpen}><label>Date<Popover.Trigger>{day?.toLocaleDateString("en-GB")}</Popover.Trigger></label><Popover.Portal><Popover.Content><DayPicker mode="single" selected={day} defaultMonth={day} onSelect={next => { setDay(next); setOpen(false); }}/></Popover.Content></Popover.Portal></Popover.Root>; };
