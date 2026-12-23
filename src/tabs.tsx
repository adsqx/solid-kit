// Tabs: the parts stay separate, so the list can sit in a card's header and the panels anywhere under it.
import { createContext, createEffect, createSignal, createUniqueId, untrack, useContext, type Accessor, type JSX } from "solid-js";
import { give, invoke, root } from "./presentation";
import "./tabs.css";

const tokens = (base: string, value: string) => base + "-" + encodeURIComponent(value);
type NativeDiv = JSX.HTMLAttributes<HTMLDivElement>;
type NativeButton = JSX.ButtonHTMLAttributes<HTMLButtonElement>;
type Orientation = "horizontal" | "vertical";
type TabsState = {
  value: Accessor<string | undefined>;
  select: (value: string) => void;
  focusValue: Accessor<string | undefined>;
  setFocusValue: (value: string | undefined) => void;
  /** Where the Tab key enters the list: the chosen tab, or the first one that works. */ stop: Accessor<string | undefined>;
  setStop: (value: string | undefined) => void;
  orientation: Accessor<Orientation>;
  automatic: Accessor<boolean>;
  loop: Accessor<boolean>;
  triggerId: (value: string) => string;
  panelId: (value: string) => string;
};
const TabContext = createContext<TabsState>();
function useTabs(): TabsState {
  const tabs = useContext(TabContext);
  if (!tabs) throw new Error("TabsList, TabsTrigger and TabsPanel must be inside Tabs");
  return tabs;
}
export type TabsProps = Omit<NativeDiv, "onChange"> & {
  value?: string | undefined;
  defaultValue?: string | undefined;
  onValueChange?: ((value: string) => void) | undefined;
  orientation?: Orientation | undefined;
  activationMode?: "automatic" | "manual" | undefined;
  loop?: boolean | undefined;
};
/** Accessible, composable tab set. Keep controlled value on an enabled tab. */
export function Tabs(props: TabsProps) {
  const attrs = root(props, ["value", "defaultValue", "onValueChange", "orientation", "activationMode", "loop", "children"], "kit-tabs");
  const [selected, setSelected] = createSignal(props.defaultValue);
  const [focusValue, setFocusValue] = createSignal<string>(), [stop, setStop] = createSignal<string>();
  const base = "kit-tabs-" + createUniqueId();
  const value = () => props.value ?? selected();
  const state: TabsState = {
    value,
    select(next) {
      if (next === value()) return;
      if (props.value === undefined) setSelected(next);
      props.onValueChange?.(next);
    },
    focusValue,
    setFocusValue,
    stop: () => stop() ?? value(),
    setStop,
    orientation: () => props.orientation ?? "horizontal",
    automatic: () => props.activationMode !== "manual",
    loop: () => props.loop !== false,
    triggerId: item => tokens(base + "-tab", item),
    panelId: item => tokens(base + "-panel", item),
  };
  return <TabContext.Provider value={state}>
    <div {...attrs} data-orientation={state.orientation()}>{props.children}</div>
  </TabContext.Provider>;
}
export type TabsListProps = Omit<NativeDiv, "role" | "aria-orientation">;
export function TabsList(props: TabsListProps) {
  const state = useTabs();
  const attrs = root(props, ["ref", "onKeyDown", "onFocusOut"], "kit-tabs-list");
  let list!: HTMLDivElement;
  const enabledTabs = () => Array.from(list.querySelectorAll<HTMLButtonElement>("button[data-kit-tab]"))
    .filter(tab => !tab.disabled && tab.closest("[data-kit-tablist]") === list);
  createEffect(() => {
    const now = state.value(), tabs = enabledTabs().map(tab => tab.dataset["kitTab"]!);
    if (now === undefined && tabs[0] !== undefined) untrack(() => state.select(tabs[0]!));
    else state.setStop(tabs.includes(now!) ? now : tabs[0]);
  });
  const navigate: JSX.EventHandler<HTMLDivElement, KeyboardEvent> = event => {
    invoke(props.onKeyDown, event);
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = event.target.closest<HTMLButtonElement>("button[data-kit-tab]");
    if (!target || target.closest("[data-kit-tablist]") !== list) return;
    const vertical = state.orientation() === "vertical";
    const rtl = !vertical && getComputedStyle(list).direction === "rtl";
    const delta = vertical
      ? event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0
      : event.key === "ArrowRight" ? (rtl ? -1 : 1) : event.key === "ArrowLeft" ? (rtl ? 1 : -1) : 0;
    if (!delta && event.key !== "Home" && event.key !== "End") return;
    const available = enabledTabs(), at = available.indexOf(target);
    if (at < 0 || !available.length) return;
    event.preventDefault();
    let next = event.key === "Home" ? 0 : event.key === "End" ? available.length - 1 : at + delta;
    next = state.loop() ? (next + available.length) % available.length : Math.max(0, Math.min(next, available.length - 1));
    available[next]?.focus();
  };
  return <div {...attrs} role="tablist" aria-orientation={state.orientation()}
    data-kit-tablist ref={el => { list = el; give(props.ref, el); }} onKeyDown={navigate}
    onFocusOut={event => {
      invoke(props.onFocusOut, event);
      if (!(event.relatedTarget instanceof Node) || !list.contains(event.relatedTarget)) state.setFocusValue(undefined);
    }}/>;
}
export type TabsTriggerProps = Omit<NativeButton, "role" | "aria-selected" | "aria-controls" | "value" | "id" | "tabIndex" | "type"> & { value: string };
export function TabsTrigger(props: TabsTriggerProps) {
  const state = useTabs();
  const attrs = root(props, ["value", "onClick", "onFocus"], "kit-tabs-trigger");
  const selected = () => state.value() === props.value;
  return <button {...attrs} data-kit-tab={props.value} type="button" role="tab"
    id={state.triggerId(props.value)} aria-selected={selected()} aria-controls={state.panelId(props.value)}
    tabIndex={(state.focusValue() ?? state.stop()) === props.value && !props.disabled ? 0 : -1}
    onFocus={event => {
      invoke(props.onFocus, event);
      if (!event.defaultPrevented && !props.disabled) {
        state.setFocusValue(props.value);
        if (state.automatic()) state.select(props.value);
      }
    }}
    onClick={event => {
      invoke(props.onClick, event);
      if (!event.defaultPrevented && !props.disabled) state.select(props.value);
    }}/>;
}
export type TabsPanelProps = Omit<NativeDiv, "role" | "aria-labelledby" | "id" | "hidden"> & { value: string };
/** Panels stay mounted so local state and focus targets are not recreated on every switch. */
export function TabsPanel(props: TabsPanelProps) {
  const state = useTabs();
  const attrs = root(props, ["value"], "kit-tabs-panel");
  return <div tabIndex={0} {...attrs} role="tabpanel"
    id={state.panelId(props.value)} aria-labelledby={state.triggerId(props.value)} hidden={state.value() !== props.value}/>;
}
