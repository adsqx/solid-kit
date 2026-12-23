import {
  createContext, createEffect, createMemo, createSignal, createUniqueId, For, onCleanup, onMount,
  Show, splitProps, useContext, type Accessor, type JSX,
} from "solid-js";
import "./interactive.css";

const cls = (base: string, extra?: string) => extra ? base + " " + extra : base;
const tokens = (base: string, value: string) => base + "-" + encodeURIComponent(value);
type NativeDiv = JSX.HTMLAttributes<HTMLDivElement>;
type NativeButton = JSX.ButtonHTMLAttributes<HTMLButtonElement>;
type Look = Pick<NativeDiv, "class" | "style" | "classList">;
type Slot = JSX.Element;
function invoke<T, E extends Event>(
  handler: JSX.EventHandlerUnion<T, E> | undefined,
  event: Parameters<JSX.EventHandler<T, E>>[0],
) {
  if (typeof handler === "function") handler(event);
  else if (handler) handler[0](handler[1], event);
}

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
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  orientation?: Orientation;
  activationMode?: "automatic" | "manual";
  loop?: boolean;
};
/** Accessible, composable tab set. Keep controlled value on an enabled tab. */
export function Tabs(props: TabsProps) {
  const [own, div] = splitProps(props, [
    "value", "defaultValue", "onValueChange", "orientation", "activationMode", "loop", "class", "children",
  ]);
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
    <div {...div} class={cls("kit-tabs", own.class)} data-orientation={state.orientation()}>{own.children}</div>
  </TabContext.Provider>;
}
export type TabsListProps = Omit<NativeDiv, "role" | "aria-orientation">;
export function TabsList(props: TabsListProps) {
  const state = useTabs();
  const [own, div] = splitProps(props, ["class", "ref", "onKeyDown", "onFocusOut"]);
  let list!: HTMLDivElement;
  const enabledTabs = () => Array.from(list.querySelectorAll<HTMLButtonElement>("button[data-kit-tab]"))
    .filter(tab => !tab.disabled && tab.closest("[data-kit-tablist]") === list);
  onMount(() => {
    if (state.value() === undefined) {
      const first = enabledTabs()[0]?.dataset.kitTab;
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
  return <div {...div} class={cls("kit-tabs-list", own.class)} role="tablist" aria-orientation={state.orientation()}
    data-kit-tablist ref={el => { list = el; if (typeof own.ref === "function") own.ref(el); }} onKeyDown={navigate}
    onFocusOut={event => {
      invoke(own.onFocusOut, event);
      if (!(event.relatedTarget instanceof Node) || !list.contains(event.relatedTarget)) state.setFocusValue(undefined);
    }}/>;
}
export type TabsTriggerProps = Omit<NativeButton, "role" | "aria-selected" | "aria-controls" | "value" | "id" | "tabIndex" | "type"> & { value: string };
export function TabsTrigger(props: TabsTriggerProps) {
  const state = useTabs();
  const [own, button] = splitProps(props, ["value", "class", "onClick", "onFocus"]);
  const selected = () => state.value() === own.value;
  return <button {...button} class={cls("kit-tabs-trigger", own.class)} data-kit-tab={own.value} type="button" role="tab"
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
  const [own, div] = splitProps(props, ["value", "class"]);
  return <div tabIndex={0} {...div} class={cls("kit-tabs-panel", own.class)} role="tabpanel"
    id={state.panelId(own.value)} aria-labelledby={state.triggerId(own.value)} hidden={state.value() !== own.value}/>;
}
/** Keep document listeners off until a popup actually opens. */
function onOutside(open: Accessor<boolean>, root: () => HTMLElement, close: () => void) {
  createEffect(() => {
    if (!open()) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root().contains(event.target)) close();
    };
    document.addEventListener("pointerdown", outside, true);
    onCleanup(() => document.removeEventListener("pointerdown", outside, true));
  });
}
export type MenuAction = {
  id: string;
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  content?: Slot;
};
export type ActionMenuProps = Look & {
  /** Text label of the trigger (and default accessible name of the popup). */
  label: string;
  actions: readonly MenuAction[];
  triggerContent?: Slot;
  triggerProps?: Omit<NativeButton, "children" | "type" | "role" | "aria-haspopup" | "aria-expanded" | "aria-controls" | "onClick" | "onKeyDown">;
  align?: "start" | "end";
};
export function ActionMenu(props: ActionMenuProps) {
  const id = "kit-menu-" + createUniqueId();
  const [open, setOpen] = createSignal(false);
  let root!: HTMLDivElement, trigger!: HTMLButtonElement, panel!: HTMLDivElement;
  let typed = "", lastTyped = 0;
  const items = () => Array.from(panel?.querySelectorAll<HTMLButtonElement>("[data-kit-action]") ?? [])
    .filter(item => !item.disabled);
  function close(restore = false) {
    if (!open()) return;
    if (restore) trigger.focus({ preventScroll: true });
    setOpen(false);
  }
  function show(last = false) {
    if (!props.actions.some(item => !item.disabled)) return;
    typed = ""; lastTyped = 0;
    setOpen(true);
    queueMicrotask(() => { if (open()) (last ? items().at(-1) : items()[0])?.focus(); });
  }
  onOutside(open, () => root, () => close());
  createEffect(() => { if (open() && !props.actions.some(item => !item.disabled)) close(); });
  const onMenuKey: JSX.EventHandler<HTMLDivElement, KeyboardEvent> = event => {
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(true); return; }
    if (event.key === "Tab") { queueMicrotask(() => { if (open() && !panel.contains(document.activeElement)) close(); }); return; }
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    const enabled = items(), at = enabled.indexOf(document.activeElement as HTMLButtonElement);
    if (!enabled.length) return;
    if (event.key === "Home" || event.key === "End" || event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const last = enabled.length - 1, next = event.key === "Home" ? 0 : event.key === "End" ? last
        : event.key === "ArrowDown" ? (at + 1) % enabled.length : (at < 0 ? last : (at + last) % enabled.length);
      enabled[next]?.focus();
      return;
    }
    if (event.key.length === 1 && /\S/u.test(event.key)) {
      const now = performance.now(), key = event.key.toLocaleLowerCase();
      typed = now - lastTyped > 600 ? key : typed + key; lastTyped = now;
      // Pressing one letter repeatedly cycles through matches for that letter.
      const prefix = [...typed].every(char => char === key) ? key : typed;
      const start = prefix.length === 1 ? at + 1 : Math.max(0, at);
      for (let i = 0; i < enabled.length; i++) {
        const node = enabled[(start + i) % enabled.length];
        if (node?.dataset.label?.toLocaleLowerCase().startsWith(prefix)) { event.preventDefault(); node.focus(); break; }
      }
    }
  };
  return <div class={cls("kit-choice-root", props.class)} classList={props.classList} style={props.style} ref={root}
    onFocusOut={event => { if (event.relatedTarget instanceof Node && !root.contains(event.relatedTarget)) close(); }}>
    <button {...props.triggerProps} class={cls("kit-button kit-menu-trigger", props.triggerProps?.class)} data-look="soft" type="button"
      aria-label={props.triggerProps?.["aria-label"] ?? props.label}
      aria-haspopup="menu" aria-expanded={open()} aria-controls={open() ? id : undefined}
      ref={el => { trigger = el; const ref = props.triggerProps?.ref; if (typeof ref === "function") ref(el); }}
      onClick={() => open() ? close() : show()} onKeyDown={event => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault(); show(event.key === "ArrowUp");
        }
      }}>{props.triggerContent ?? props.label}</button>
    <Show when={open()}>
      <div id={id} role="menu" aria-label={props.label} class="kit-choice-popup kit-action-menu" ref={panel}
        data-align={props.align ?? "end"} onKeyDown={onMenuKey}>
        <For each={props.actions}>{item => <button type="button" role="menuitem" class="kit-choice-item" tabindex="-1"
          data-kit-action={item.id} data-label={item.label} aria-label={item.label} disabled={item.disabled}
          onClick={() => { close(true); item.onSelect(); }}>{item.content ?? item.label}</button>}</For>
      </div>
    </Show>
  </div>;
}
export type ComboOption = { value: string; label: string; disabled?: boolean };
export type ComboboxProps<T extends ComboOption = ComboOption> = Look & {
  label: string;
  options: readonly T[];
  value: string | null;
  onValueChange: (value: string, option: T) => void;
  noResults?: Slot;
  renderOption?: (option: T) => Slot;
  filter?: (option: T, query: string) => boolean;
  inputProps?: Omit<JSX.InputHTMLAttributes<HTMLInputElement>, "value" | "role" | "type" | "onInput" | "onClick"
    | "onKeyDown" | "aria-controls" | "aria-activedescendant" | "aria-expanded" | "aria-autocomplete">;
};
const normalized = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase().replaceAll("ł", "l");
/** Editable, controlled single-select combobox. Option values must be unique. */
export function Combobox<T extends ComboOption>(props: ComboboxProps<T>) {
  const base = "kit-combobox-" + createUniqueId(), listId = base + "-list";
  const inputId = () => props.inputProps?.id ?? base;
  const optionId = (value: string) => tokens(base + "-option", value);
  const selectedLabel = createMemo(() => props.options.find(option => option.value === props.value)?.label ?? "");
  const [open, setOpen] = createSignal(false), [query, setQuery] = createSignal(""), [editing, setEditing] = createSignal(false);
  const [active, setActive] = createSignal<string>();
  const choices = createMemo(() => {
    if (!editing()) return props.options;
    const value = normalized(query());
    return props.options.filter(option => props.filter
      ? props.filter(option, query())
      : normalized(option.label).includes(value));
  });
  const enabled = createMemo(() => choices().filter(option => !option.disabled));
  const activeOption = createMemo(() => enabled().find(option => option.value === active()));
  let root!: HTMLDivElement, input!: HTMLInputElement;
  function show() {
    if (open()) return;
    setQuery(selectedLabel());
    setEditing(false);
    setActive(undefined);
    setOpen(true);
  }
  function close() { setOpen(false); setActive(undefined); setEditing(false); }
  function choose(option: T) {
    if (option.disabled) return;
    props.onValueChange(option.value, option);
    close();
    input.focus({ preventScroll: true });
  }
  function move(delta: number) {
    show();
    const list = enabled(), at = list.findIndex(option => option.value === active());
    const next = list[at < 0 ? (delta > 0 ? 0 : list.length - 1) : (at + delta + list.length) % list.length];
    setActive(next?.value);
    if (next) queueMicrotask(() => {
      if (open() && active() === next.value) document.getElementById(optionId(next.value))?.scrollIntoView({ block: "nearest" });
    });
  }
  onOutside(open, () => root, close);
  const key: JSX.EventHandler<HTMLInputElement, KeyboardEvent> = event => {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); move(event.key === "ArrowDown" ? 1 : -1); }
    else if (event.key === "Escape" && open()) { event.preventDefault(); event.stopPropagation(); close(); }
    else if (event.key === "Tab" && open()) close();
    else if (event.key === "Enter" && open()) {
      const choice = activeOption();
      if (choice) { event.preventDefault(); choose(choice); }
    }
  };
  return <div class={cls("kit-choice-root kit-combobox", props.class)} classList={props.classList} style={props.style}
    ref={root} onFocusOut={event => {
      if (event.relatedTarget instanceof Node && !root.contains(event.relatedTarget)) close();
    }}>
    <label class="kit-field-label" for={inputId()}>{props.label}</label>
    <input {...props.inputProps} class={cls("kit-combobox-input", props.inputProps?.class)} type="text"
      id={inputId()} role="combobox" aria-expanded={open()} aria-autocomplete="list"
      aria-controls={open() ? listId : undefined} aria-activedescendant={open() && activeOption() ? optionId(activeOption()!.value) : undefined}
      ref={el => { input = el; const ref = props.inputProps?.ref; if (typeof ref === "function") ref(el); }}
      autocomplete={props.inputProps?.autocomplete ?? "off"} value={open() ? query() : selectedLabel()} onClick={show} onKeyDown={key}
      onInput={event => {
        setQuery(event.currentTarget.value); setEditing(true); setActive(undefined); setOpen(true);
      }}/>
    <Show when={open()}>
      <div class="kit-choice-popup kit-combobox-popup" data-align="start">
        <div id={listId} role="listbox" aria-label={props.label} class="kit-combobox-list">
          <For each={choices()}>{option => <div role="option" id={optionId(option.value)} class="kit-choice-item"
            aria-selected={props.value === option.value} aria-disabled={option.disabled || undefined}
            data-active={active() === option.value || undefined}
            onMouseDown={event => event.preventDefault()} onClick={() => choose(option)}>{props.renderOption?.(option) ?? option.label}</div>}</For>
        </div>
        <Show when={!choices().length}><div class="kit-choice-empty" role="status">{props.noResults ?? "No results"}</div></Show>
      </div>
    </Show>
  </div>;
}
