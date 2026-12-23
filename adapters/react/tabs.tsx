/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { createContext, useContext, useId, useLayoutEffect, useState } from "react";
import { part, useElement, type Native, type Part } from "./presentation";
import "../../src/tabs.css";

type Orientation = "horizontal" | "vertical";
type TabsState = {
  value: string | undefined; select: (next: string) => void; stop: string | undefined;
  focus: (value: string | undefined) => void; setFirst: (value: string | undefined) => void;
  orientation: Orientation; automatic: boolean; loop: boolean; base: string;
};
const TabContext = /* @__PURE__ */ createContext<TabsState | null>(null);
function useTabs() {
  const tabs = useContext(TabContext);
  if (!tabs) throw new Error("TabsList, TabsTrigger and TabsPanel must be inside Tabs");
  return tabs;
}
type NativeDiv = Part<HTMLDivElement>;
type NativeButton = Native<"button">;
export type TabsProps = Omit<NativeDiv, "onChange"> & {
  value?: string | undefined;
  defaultValue?: string | undefined;
  onValueChange?: ((value: string) => void) | undefined;
  orientation?: Orientation | undefined;
  activationMode?: "automatic" | "manual" | undefined;
  loop?: boolean | undefined;
};
export function Tabs({ value: controlled, defaultValue, onValueChange, orientation = "horizontal", activationMode, loop = true, ...rest }: TabsProps) {
  const [local, set] = useState(defaultValue), [focused, focus] = useState<string>(), [first, setFirst] = useState<string>();
  const value = controlled ?? local, base = useId();
  function select(next: string) {
    if (next === value) return;
    if (controlled === undefined) set(next);
    onValueChange?.(next);
  }
  return <TabContext value={{ value, select, focus, stop: focused ?? first ?? value, setFirst, orientation, automatic: activationMode !== "manual", loop, base }}>
    <div {...part("kit-tabs", rest)} data-orientation={orientation}/>
  </TabContext>;
}
export type TabsListProps = Omit<NativeDiv, "role" | "aria-orientation">;
export function TabsList({ ref, onKeyDown, onBlur, ...rest }: TabsListProps) {
  const state = useTabs(), [list, connect] = useElement(ref);
  function enabledTabs() {
    return Array.from(list.current!.querySelectorAll<HTMLButtonElement>("button[data-kit-tab]"))
      .filter(tab => !tab.disabled && tab.closest("[data-kit-tablist]") === list.current);
  }
  useLayoutEffect(() => {
    const tabs = enabledTabs().map(tab => tab.dataset["kitTab"]!);
    if (state.value === undefined && tabs[0] !== undefined) state.select(tabs[0]);
    else state.setFirst(state.value !== undefined && tabs.includes(state.value) ? state.value : tabs[0]);
  });
  return <div {...part("kit-tabs-list", rest)} role="tablist" aria-orientation={state.orientation}
    data-kit-tablist="" ref={connect} onKeyDown={event => {
      onKeyDown?.(event);
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = (event.target as Element).closest<HTMLButtonElement>("button[data-kit-tab]");
      if (!target || target.closest("[data-kit-tablist]") !== event.currentTarget) return;
      const vertical = state.orientation === "vertical", rtl = !vertical && getComputedStyle(event.currentTarget).direction === "rtl";
      const delta = vertical ? event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0
        : event.key === "ArrowRight" ? (rtl ? -1 : 1) : event.key === "ArrowLeft" ? (rtl ? 1 : -1) : 0;
      if (!delta && event.key !== "Home" && event.key !== "End") return;
      const available = enabledTabs(), at = available.indexOf(target);
      if (at < 0) return;
      event.preventDefault();
      const next = event.key === "Home" ? 0 : event.key === "End" ? available.length - 1 : at + delta;
      available[state.loop ? (next + available.length) % available.length : Math.max(0, Math.min(next, available.length - 1))]?.focus();
    }} onBlur={event => {
      onBlur?.(event);
      if (!event.currentTarget.contains(event.relatedTarget)) state.focus(undefined);
    }}/>;
}
export type TabsTriggerProps = Omit<NativeButton, "role" | "aria-selected" | "aria-controls" | "value" | "id" | "tabIndex" | "type"> & { value: string };
export function TabsTrigger({ value, onClick, onFocus, ...rest }: TabsTriggerProps) {
  const state = useTabs(), name = encodeURIComponent(value);
  return <button {...part("kit-tabs-trigger", rest)} data-kit-tab={value} type="button" role="tab"
    id={state.base + "-tab-" + name} aria-selected={state.value === value} aria-controls={state.base + "-panel-" + name}
    tabIndex={state.stop === value && !rest.disabled ? 0 : -1}
    onFocus={event => {
      onFocus?.(event);
      if (!event.defaultPrevented && !rest.disabled) {
        state.focus(value);
        if (state.automatic) state.select(value);
      }
    }}
    onClick={event => { onClick?.(event); if (!event.defaultPrevented && !rest.disabled) state.select(value); }}/>;
}
export type TabsPanelProps = Omit<NativeDiv, "role" | "aria-labelledby" | "id" | "hidden"> & { value: string };
export function TabsPanel({ value, ...rest }: TabsPanelProps) {
  const state = useTabs(), name = encodeURIComponent(value);
  return <div tabIndex={0} {...part("kit-tabs-panel", rest)} role="tabpanel"
    id={state.base + "-panel-" + name} aria-labelledby={state.base + "-tab-" + name} hidden={state.value !== value}/>;
}
