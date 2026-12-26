# Make it yours

## Four ways, from the smallest

1. **A variable** on a block or on any parent: `<Card style={{ "--kit-radius": "4px" }}/>`.
2. **Your class, style, `ref`, handlers, `data-*`, `aria-*`** on any block. They go to its root element, or to the control itself in form blocks
   (`TextField` puts them on the `<input>`; the frame takes `rootClass`). A class adds to the built-in one.
3. **`parts`** for the elements inside: `<Card parts={{ title: { class: "display" }, footer: { style: { "justify-content": "end" } } }}/>`.
4. **Slots and smaller blocks.** Every text is a slot that takes JSX. Lists take a `renderOption` or a function. When the arrangement itself is
   different, build it from the pieces the kit uses: `CardHeader`, `Fold`, `FormField`, `InputGroup`, `Popover`, `createWindow`.

```tsx
import { Notifications, Row, type Notice } from "@adsq/solid-kit";

export const Bell = (props: { items: Notice[]; terminal: boolean }) => <Notifications label="Notifications" items={props.items} empty="Nothing new"
  triggerProps={{ class: "toolbar-bell" }}
  cardProps={{ class: props.terminal ? "monochrome" : undefined, style: { "--kit-radius": props.terminal ? "0" : "22px" } }}
  renderRow={notice => <Row lead={notice.lead} title={notice.title} note={notice.note} parts={{ main: { class: "notification-copy" } }}/>}/>;
```

Three things to know:

- **An icon that a list keeps is a function**, `icon: () => <HomeIcon/>`, when it shows in more than one place. JSX makes one real element, and one element
  can only be in one place at a time.
- **Name a part only where you change it.** A part that nobody touched is a plain copy of its template and costs nothing.
- **Handlers run before the kit's own.** `event.preventDefault()` in yours stops what the kit would do, where the browser event allows it (`onKeyDown`, `onCancel`).

## Variables

Colours and surfaces are in [`src/tokens.css`](src/tokens.css): `--background`, `--sheet`, `--ink`, `--muted`, `--accent`, `--positive`, `--negative`, `--border`,
`--control`, `--control-active`, `--field-bg`, `--card-fill`, `--card-line`, `--card-corner`, `--card-shadow`. The kit has no other colours of its own.

| For | Variables |
|---|---|
| Any surface | `--kit-pad`, `--kit-gap`, `--kit-radius`, `--kit-fill`, `--kit-line`, `--kit-shadow`, `--kit-tint`, `--kit-focus` |
| Controls | `--kit-control-radius`, `--kit-control-height`, `--kit-field-radius`, `--kit-button-radius`, `--kit-button-line`, `--kit-active-fill`, `--kit-choice-size`, `--kit-choice-radius`, `--kit-choice-fill`, `--kit-switch-knob`, `--kit-segment-radius` |
| Panels and windows | `--kit-popup-fill`, `--kit-popup-radius`, `--kit-popup-max-height`, `--kit-panel-width`, `--kit-panel-height`, `--kit-item-height`, `--kit-item-radius`, `--kit-dialog-width`, `--kit-dialog-pad`, `--kit-sheet-radius`, `--kit-backdrop`, `--kit-tooltip-fill`, `--kit-tooltip-ink`, `--kit-tooltip-radius`, `--kit-toaster-width` |
| Data | `--kit-lead`, `--kit-row-about`, `--kit-table-head`, `--kit-progress`, `--kit-progress-fill`, `--kit-bar`, `--kit-bar-fill`, `--kit-spark`, `--kit-height`, `--kit-ring-size` |
| Chat | `--kit-bubble`, `--kit-bubble-pad`, `--kit-bubble-radius`, `--kit-code-fill`, `--kit-code-height`, `--kit-mono` |
| Lettering | `--kit-display` (the font of titles and figures), `--kit-display-weight`, `--kit-display-scale`, `--kit-display-space`, `--kit-eyebrow-ink`, `--kit-eyebrow-font`, `--kit-eyebrow-weight`, `--kit-eyebrow-space`, `--kit-button-weight`, `--kit-button-space`, `--kit-label-font` and `--kit-label-case` (buttons, tabs, small labels) |
| Lines and corners | `--kit-stroke` (their width), `--kit-edge` (the line of controls), `--kit-corner` (a `corner-shape`, where the browser has it), `--kit-dialog-radius`, `--kit-toast-radius`, `--kit-message-radius`, `--kit-chip-radius` |
| Depth and press | `--kit-raised-shadow`, `--kit-float-shadow`, `--kit-button-shadow`, `--kit-press` (a `transform`), `--kit-press-shadow` |
| Main action and picked state | `--kit-solid`, `--kit-on-solid`, `--kit-solid-line`, `--kit-solid-shadow`, `--kit-solid-dots`, `--kit-pick`, `--kit-on-pick`, `--kit-pick-line`, `--kit-on-choice` |
| Tinted things | `--kit-accent-fill` (a gradient), `--kit-accent-line`, `--kit-accent-muted` (small words on it), `--kit-solid-radius` (the main button), `--kit-rail-radius` (segments in a rail), `--kit-choice-edge` (the line of a box that is not ticked), `--kit-tab-ink`, `--kit-scroll` (the bar of a scroll area), `--kit-bubble-fill` (a gradient), `--kit-bubble-line`, `--kit-message-tone`, `--kit-badge-fill`, `--kit-badge-pad`, `--kit-badge-radius`, `--kit-badge-shadow`, `--kit-badge-mask`, `--kit-badge-turn`, `--kit-avatar-fill`, `--kit-avatar-ink` |
| Cards to choose from, routes, loading | `--kit-tile` (the least width), `--kit-tiles-gap`, `--kit-tile-media`, `--kit-tile-radius`, `--kit-tile-fill`, `--kit-tile-line`, `--kit-tile-weight`, `--kit-track`, `--kit-track-bed`, `--kit-track-line`, `--kit-track-time`, `--kit-loader`, `--kit-loader-fill` |
| Decoration | `--kit-sticker`, `--kit-on-sticker`, `--kit-sticker-rim`, `--kit-sticker-radius`, `--kit-stamp`, `--kit-marker`, `--kit-on-marker`, `--kit-marquee-time`, `--kit-fan-card`, `--kit-fan-step`, `--kit-fan-turn` |
| The rest | `--kit-avatar`, `--kit-coin`, `--kit-day`, `--kit-day-radius`, `--kit-code`, `--kit-slide`, `--kit-sidebar`, `--kit-sidebar-height`, `--kit-command-height`, `--kit-skeleton-radius` |

### A skin of your own

A skin is a set of these under one attribute. Copy a file from [`src/skins/`](src/skins), change the name and the values, and leave out what you do not need: a missing variable is the kit's own value.
Keep its first rule, `:where([data-skin])`. It clears what a skin around yours has set. Colours and surfaces are the plain names (`--ink`, `--sheet`), all else starts with `--kit-`.
A skin without a font takes the one of the page. A web font belongs in the file of the skin, as an `@font-face`: the browser fetches it when a text needs it. To keep the page still while it arrives, run `node adapters/stand-ins.mjs` in this repository: it measures the typefaces of every skin and writes a system font of the same size next to each.

A value that differs by theme is written once, for both: `--kit-line: var(--kit-dark, #333) var(--kit-light, #ddd)`. It then follows the nearest `data-theme`, however themes and skins nest.

A panel, a window or a toast that closes plays its closing animation with the class `kit-leaving`. It takes no clicks and readers do not see it. Give that class
another `animation` to change it; with reduced motion there is none.

## With Tailwind 4

If your app supplies all styles, use `solidKitUnstyled()` from `@adsq/solid-kit/vite` in the Vite plugins array. This removes Kit CSS under `src/`, including tokens and skins. Classes, attributes and behavior stay in place. Supply layout, focus, hidden states and any screen-reader-only rules yourself. Use one of these two plugins at a time.

Plain styles win over the ones in a layer, so a utility on a block would do nothing. The plugin puts the kit's styles in a layer of their own:

```js
// vite.config.js
import { solidKitLayer } from "@adsq/solid-kit/vite";
export default { plugins: [solidKitLayer(), tailwindcss(), solid()] };
```

```css
@layer theme, base, kit, components, utilities;
@import "tailwindcss";
```

Then `<Card class="rounded-none p-10 bg-none bg-red-500">` does what it says. `bg-none` is there because a card's surface is a gradient, and a gradient covers a colour.

## With any state

Blocks take a value and say when it should change. Read the value in JSX, and only the text that shows it moves.

```tsx
import { createSolidStore } from "@adsq/solid-signal-store";
import { DataTable, Select, TextField } from "@adsq/solid-kit";

type Order = { id: string; name: string; total: number };
const { store } = createSolidStore({ query: "", city: null as string | null, orders: [] as Order[] }, "orders");

export const Orders = () => <>
  <TextField label="Find" type="search" value={store.query()} onInput={event => { store.$draft.query = event.currentTarget.value; }}/>
  <Select label="City" options={[{ value: "waw", label: "Warsaw" }]} value={store.city()} onValueChange={city => { store.$draft.city = city; }}/>
  <DataTable label="Orders" rows={store.orders()} by={order => order.id} height="60vh" columns={[
    { id: "name", head: "Name", cell: order => order().name, sort: order => order.name },
    { id: "total", head: "Total", cell: order => order().total, sort: order => order.total },
  ]}/>
</>;
```

**Search on a server.** `<Combobox onQuery={load} loading={busy()} options={found()}/>` calls you with every change of the text and then shows `options` as they are;
without `onQuery` it filters them itself. A chosen option keeps its name when it is no longer in the list. `Command` has `onQuery` too.

**Forms.** Every field takes `name` and `required` and goes with a native form, `Select`, `Combobox`, `DatePicker`, `RadioGroup` and `Segments` too. `onClear` shows a button that empties
the field. Your page holds the values, so a reset is yours as well: set them in `onReset`.

**Links of a router.** `<KitLink as={A} href="/orders">` and `<NavItem as={A} href="/orders" end>` take the router's own link and its props, with their types.

**Another language.** The words that the kit says itself are props with an English default: `closeLabel`, `clearLabel`, `removeLabel`, `allLabel`, `monthLabel`, `slideLabel`, `labels` on a `Trace`.
Calendars follow `lang`, then the language of the page.

The same with Solid's own `createStore` or signals. For data that changes many times a second:

- change records in place (`setOrders(3, "total", 12)`) or give new ones; `DataTable`, `VirtualList` and `Each` keep the row by its key either way;
- put several changes from one message in one `batch()`;
- give a long table a `height`, so it mounts only the rows in view. This matters more than anything else on this list;
- do not sort by a value that moves on every tick, unless the order has to follow.

## A chat

`ChatLog`, `Bubble`, `Trace`, `CodeBlock` and `ChatInput` know no protocol. Give them text and states from any source.

```tsx
import { For, createSignal } from "solid-js";
import { Bubble, ChatInput, ChatLog, Prose, Trace, TraceStep, type StepState } from "@adsq/solid-kit";

type Call = { name: string; state: StepState; input: string; output?: string; ms?: number };
type Message = { id: string; mine: boolean; text: string; calls: Call[]; writing: boolean };

export function Talk(props: { messages: Message[]; onSend: (text: string) => void; onStop: () => void }) {
  const [text, setText] = createSignal(""), busy = () => props.messages.at(-1)?.writing;
  return <>
    <ChatLog label="Conversation"><For each={props.messages}>{message =>
      <Bubble from={message.mine ? "me" : "plain"} busy={message.writing}>
        <Trace title="Steps" open={message.writing}><For each={message.calls}>{call =>
          <TraceStep title={call.name} state={call.state} input={call.input} output={call.output} note={call.ms && `${call.ms} ms`}/>}</For></Trace>
        <Prose>{message.text}</Prose>
      </Bubble>}</For></ChatLog>
    <ChatInput label="Write a message" value={text()} onInput={setText} busy={busy()} onStop={props.onStop} onSend={value => { setText(""); props.onSend(value); }}/>
  </>;
}
```

**Steps of an agent.** `Trace` also draws plain objects, so a stream only has to fill a list. A step is
`{ id, kind: "reasoning" | "tool" | "search" | "task" | "source", title, status: "pending" | "running" | "done" | "error" | "approval", startedAt?, endedAt?, input?, output?, detail?, url?, children? }`
(`TraceItem`). The trace opens while something runs and folds when it is over, until the reader folds it; reasoning says how long it took; an approval gets two buttons.

```tsx
import { Trace, type TraceItem } from "@adsq/solid-kit";

export const Steps = (props: { steps: readonly TraceItem[]; decide: (id: string, approved: boolean) => void }) =>
  <Trace steps={props.steps} onApprove={props.decide}/>;
```

The same in React; in Angular `<kit-trace [steps]="steps" (approve)="decide($event)"/>`. `renderDetail` (Angular: `detailTemplate`) draws a step's `detail`,
as Markdown for one. `input` and `output` that are not strings are shown as JSON. A link is made only of a web, mail or relative address.

### With Chat Maker

[Chat Maker](https://github.com/adsqx/solid-chat-maker) reads the stream and draws the Markdown, the kit gives the look. No adapter is needed:

```tsx
import { For, Show } from "solid-js";
import { ChatMaker, MessageField } from "@adsq/chat-maker-solid";
import { Bubble, ChatLog, Prose, Trace, TraceStep, type StepState } from "@adsq/solid-kit";

type Step = { name: string; state: StepState; input?: string };

export const Assistant = () => <ChatLog label="Conversation">
  <ChatMaker class="kit-chat-list" fieldModes={{ steps: "snapshot" }} template={message =>
    <Bubble from={message.role === "user" ? "me" : "them"} busy={message.role !== "user" && !message.complete}>
      <Show when={message.steps?.length}><Trace title="Steps"><For each={message.steps as Step[]}>{step =>
        <TraceStep title={step.name} state={step.state} input={step.input}/>}</For></Trace></Show>
      <Prose><MessageField message={message} path="content"/></Prose>
    </Bubble>}/>
</ChatLog>;
```

## From shadcn/ui

| shadcn/ui | Here |
|---|---|
| Accordion, Collapsible | `Accordion`, `Fold`, `FoldCard` |
| Alert, Alert Dialog | `Alert`, `Message`; `AlertDialog` |
| Aspect Ratio, Resizable, Scroll Area, Separator, Carousel | `AspectRatio`, `Split`, `ScrollArea`, `Separator`, `Carousel` |
| Avatar, Badge, Kbd, Skeleton, Spinner, Progress, Empty | the same names |
| Attachment, Bubble, Message, Message Scroller, Marker | `Attachment`, `Bubble`, `ChatLog`; Marker is `<Separator label="Today"/>` |
| Breadcrumb, Pagination, Navigation Menu, Sidebar, Tabs | `Breadcrumb`, `Pagination`, `NavMenu` with `Popover`, `Sidebar`, `Tabs` with `TabsList`, `TabsTrigger`, `TabsPanel` |
| Button, Button Group, Toggle, Toggle Group | `KitButton` and `KitLink`, `ButtonGroup`, `Toggle`, `ToggleGroup` or `Segments` |
| Calendar, Date Picker | `Calendar`, `DatePicker` (one day, a range, several months) |
| Card, Item | `Card`; `Rows` and `Row` |
| Chart | `LineChart`, `BarChart`, `Sparkline`, `RingDial` |
| Checkbox, Radio Group, Switch, Slider, Input OTP | `Checkbox`, `RadioGroup`, `Switch`, `Slider`, `CodeField` |
| Combobox, Select, Native Select | `Combobox` and `Select` (one or many, groups), `SelectField` |
| Command | `Command`, `CommandDialog` |
| Context Menu, Dropdown Menu, Menubar | `ContextMenu`, `ActionMenu` with `MenuItem`, `SubMenu`, `MenuCheck`, `MenuGroup`, `MenuLabel`, `MenuLine`; `Menubar` |
| Data Table | `DataTable`: sorting, choosing rows, pages, a window over many rows. shadcn/ui builds this from TanStack Table |
| Dialog, Drawer, Sheet, Popover, Hover Card, Tooltip | `Dialog`; `Sheet`, with `side="bottom"` for a drawer; `Popover`, `HoverCard`, `Tooltip` |
| Field, Form, Input, Input Group, Label, Textarea | `TextField`, `TextAreaField`, `FormField`, `Field`, `InputGroup`. Checking the values stays with the page |
| Sonner | `Toaster` and `toast()`, `toast.promise()` |
| Table, Typography | `Table`; `Prose` |

And what shadcn/ui does not have: `Notifications`, `Questionnaire`, `Stat`, `Facts`, `DotMeter`, `Coin`, `Each`, `VirtualList`.

**Not here:** area, radar and stacked charts, a slider with two thumbs, a direction provider (the layout follows `dir`, but the keys of menus and sliders are not
tested right to left), and a CLI that copies files. Import the block, or copy its two files from `src/`.

## From 0.1 to 0.2

Every name exported by 0.1 is still there. What can show in your page:

- `Row` lays itself out with flex, no longer with a grid. Your own `grid-template-columns` on it has no effect; `parts` and `--kit-lead` do.
- Panels (`Popover`, menus, lists) open in the browser's top layer. Nothing cuts them off, and your `z-index` for them is not needed. They are opaque by default.
- The classes `.kit-count` and `.kit-shares` are gone.
- `@adsq/solid-signal-store` is no longer a peer dependency. If your page uses it, install it.

## What is checked, and what is not

Checked in Chromium, at a desktop and a phone size: every block with its slots, own attributes, `parts`, listeners and leftovers; keys, focus and layers; live tables;
a server render and hydration, also with a server on another day; the types under every strict option of TypeScript. **Not checked:** Firefox, Safari, real phones, VoiceOver, NVDA, and pages from right to left.
