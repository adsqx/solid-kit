import { APP_ID, ElementRef, InjectionToken, inject } from "@angular/core";

/** Per Angular application, so a second server render gets the same sequence. */
const IDS = new InjectionToken<() => string>("Kit ids", {
  providedIn: "root", factory: () => {
    const prefix = "kit-" + inject(APP_ID) + "-";
    let next = 0;
    return () => prefix + ++next;
  }
});
export const uid = () => inject(IDS)();
export const hostElement = <T extends HTMLElement = HTMLElement>() => inject<ElementRef<T>>(ElementRef).nativeElement;
/** The open modal windows of the kit, the topmost last, and who wants to know when they change. */
export const windows: HTMLElement[] = [], windowsChanged = new Set<() => void>();
export const clamp = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, value));
export const rtl = (node: Element) => getComputedStyle(node).direction === "rtl";

export function navigate(event: KeyboardEvent, items: readonly HTMLElement[], vertical?: boolean, loop = true) {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const at = items.findIndex(item => item.contains(event.target as Node));
  if (at < 0) return;
  let next = at;
  switch (event.key) {
    case "Home": next = 0; break;
    case "End": next = items.length - 1; break;
    case "ArrowDown": case "ArrowUp":
      if (vertical === false) return;
      next += event.key === "ArrowDown" ? 1 : -1;
      break;
    case "ArrowRight": case "ArrowLeft":
      if (vertical === true) return;
      next += (event.key === "ArrowRight") !== rtl(items[at]!) ? 1 : -1;
      break;
    default: return;
  }
  event.preventDefault();
  items[loop ? (next + items.length) % items.length : clamp(next, 0, items.length - 1)]?.focus();
}
