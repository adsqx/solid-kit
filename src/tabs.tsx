// Tabs: the parts stay separate, so the list can sit in a card's header and the panels anywhere under it.
import { createContext, createSignal, createUniqueId, onMount, splitProps, useContext, type Accessor, type JSX } from "solid-js";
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
  const [own, div] = splitProps(props, [
    "value", "defaultValue", "onValueChange", "orientation", "activationMode", "loop", "children",
  ]), attrs = root("kit-tabs", div);
  const [selected, setSelected] = createSignal(own.defaultValue);
  const [focusValue, setFocusValue] = createSignal<string>();
  const base = "kit-tabs-" + createUniqueId();
  const value = () => own.value ?? selected();
  const state: TabsState = {
    value,
    select(next) {
      if (next === value()) return;
      if (own.value === undefined) setSelected(next);
      own.onValueChange?.(next);
    },
    focusValue,
    setFocusValue,
    orientation: () => own.orientation ?? "horizontal",
    automatic: () => own.activationMode !== "manual",
    loop: () => own.loop !== false,
    triggerId: item => tokens(base + "-tab", item),
    panelId: item => tokens(base + "-panel", item),
  };
  return <TabContext.Provider value={state}>
    <div {...attrs} data-orientation={state.orientation()}>{own.children}</div>
  </TabContext.Provider>;
}
export type TabsListProps = Omit<NativeDiv, "role" | "aria-orientation">;
export function TabsList(props: TabsListProps) {
  const state = useTabs();
  const [own, div] = splitProps(props, ["ref", "onKeyDown", "onFocusOut"]), attrs = root("kit-tabs-list", div);
  let list!: HTMLDivElement;
  const enabledTabs = () => Array.from(list.querySelectorAll<HTMLButtonElement>("button[data-kit-tab]"))
    .filter(tab => !tab.disabled && tab.closest("[data-kit-tablist]") === list);
  onMount(() => {
    if (state.value() === undefined) {
      const first = enabledTabs()[0]?.dataset["kitTab"];
      if (first !== undefined) state.select(first);
    }
  });
  const navigate: JSX.EventHandler<HTMLDivElement, KeyboardEvent> = event => {
    invoke(own.onKeyDown, event);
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
    data-kit-tablist ref={el => { list = el; give(own.ref, el); }} onKeyDown={navigate}
    onFocusOut={event => {
      invoke(own.onFocusOut, event);
      if (!(event.relatedTarget instanceof Node) || !list.contains(event.relatedTarget)) state.setFocusValue(undefined);
    }}/>;
}
export type TabsTriggerProps = Omit<NativeButton, "role" | "aria-selected" | "aria-controls" | "value" | "id" | "tabIndex" | "type"> & { value: string };
export function TabsTrigger(props: TabsTriggerProps) {
  const state = useTabs();
  const [own, button] = splitProps(props, ["value", "onClick", "onFocus"]), attrs = root("kit-tabs-trigger", button);
  const selected = () => state.value() === own.value;
  return <button {...attrs} data-kit-tab={own.value} type="button" role="tab"
    id={state.triggerId(own.value)} aria-selected={selected()} aria-controls={state.panelId(own.value)}
    tabIndex={(state.focusValue() ?? state.value()) === own.value && !button.disabled ? 0 : -1}
    onFocus={event => {
      invoke(own.onFocus, event);
      if (!event.defaultPrevented && !button.disabled) {
        state.setFocusValue(own.value);
        if (state.automatic()) state.select(own.value);
      }
    }}
    onClick={event => {
      invoke(own.onClick, event);
      if (!event.defaultPrevented && !button.disabled) state.select(own.value);
    }}/>;
}
export type TabsPanelProps = Omit<NativeDiv, "role" | "aria-labelledby" | "id" | "hidden"> & { value: string };
/** Panels stay mounted so local state and focus targets are not recreated on every switch. */
export function TabsPanel(props: TabsPanelProps) {
  const state = useTabs();
  const [own, div] = splitProps(props, ["value"]), attrs = root("kit-tabs-panel", div);
  return <div tabIndex={0} {...attrs} role="tabpanel"
    id={state.panelId(own.value)} aria-labelledby={state.triggerId(own.value)} hidden={state.value() !== own.value}/>;
}
