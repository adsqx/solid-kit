export * from "../src/index";
import { MenuIcon } from "../src/icons";
const icon = (path: string) => () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d={path}/></svg>;
export const ComboIcons = {
  Menu: MenuIcon, Home: icon("M2.5 7.2L8 2.6l5.5 4.6v6.2h-3.8V9.8H6.3v3.6H2.5z"), Card: icon("M2 4h12v8.4H2zM2 6.8h12M4.4 10h2.4"), Swap: icon("M3 5.5h9L9.6 3M13 10.5H4L6.4 13"),
  Leaf: icon("M3 13c0-6 3.6-9.4 10-10-.2 6.6-3 9.6-8 9M3 13c1.2-3 3-4.8 5.4-6"), Chart: icon("M2.5 13.4h11M4.4 10.8V8M8 10.8V4.4M11.6 10.8V6.4"),
};
