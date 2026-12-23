import type { JSX } from "solid-js";
import { adorn } from "./presentation";

const icon = (d: string) => (attrs: JSX.SvgSVGAttributes<SVGSVGElement>) => {
  const drawing = <svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={/*@once*/ d}/></svg>;
  for (const _ in attrs) return adorn(drawing, () => attrs, true);
  return drawing;
};
export const ChevronIcon = /*#__PURE__*/ icon("M4 6.2L8 10l4-3.8");
export const CloseIcon = /*#__PURE__*/ icon("M3.5 3.5l9 9m0-9l-9 9");
export const SendIcon = /*#__PURE__*/ icon("M8 13V3M3.8 7.2L8 3l4.2 4.2");
export const DownIcon = /*#__PURE__*/ icon("M8 3v10M3.8 8.8L8 13l4.2-4.2");
export const StarIcon = /*#__PURE__*/ icon("M8 2l1.8 3.8 4.1.5-3 2.9.8 4.1L8 11.3l-3.7 2 .8-4.1-3-2.9 4.1-.5z");
export const AlertIcon = /*#__PURE__*/ icon("M6.6 13.3a1.5 1.5 0 0 0 2.8 0M12 6.2a4 4 0 0 0-8 0c0 3.4-1.4 4-1.4 5.2h10.8C13.4 10.2 12 9.6 12 6.2Z");
export const PlusIcon = /*#__PURE__*/ icon("M8 3v10M3 8h10");
export const CheckIcon = /*#__PURE__*/ icon("M3.2 8.6l3 3 6.6-7");
export const RefreshIcon = /*#__PURE__*/ icon("M13.3 7.4a5.4 5.4 0 1 0-1.5 4M13.3 2.8v4.6H8.7");
export const SearchIcon = /*#__PURE__*/ icon("M7 11.6a4.6 4.6 0 1 0 0-9.2 4.6 4.6 0 0 0 0 9.2M10.4 10.4l3.4 3.4");
export const InboxIcon = /*#__PURE__*/ icon("M2.5 9.5h3l1 1.8h3l1-1.8h3M4 3.5h8l1.5 6v3.5h-11V9.5z");
export const SlidersIcon = /*#__PURE__*/ icon("M2.5 5h6m3 0h2M2.5 11h2m3 0h6M10 3.4v3.2M6 9.4v3.2");
export const CopyIcon = /*#__PURE__*/ icon("M6 6h7v7H6zM10 6V3H3v7h3");
export const BackIcon = /*#__PURE__*/ icon("M9.8 4L6 8l3.8 4");
export const NextIcon = /*#__PURE__*/ icon("M6.2 4L10 8l-3.8 4");
export const CalendarIcon = /*#__PURE__*/ icon("M3 4.5h10v8.8H3zM3 7.4h10M5.6 2.7v3M10.4 2.7v3");
export const MenuIcon = /*#__PURE__*/ icon("M2.8 4.5h10.4M2.8 8h10.4M2.8 11.5h10.4");
export const MoreIcon = /*#__PURE__*/ icon("M3.5 8h.01M8 8h.01M12.5 8h.01");
