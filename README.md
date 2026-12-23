# Solid Kit

A complete set of SolidJS blocks for apps, dashboards and chats. It covers what shadcn/ui covers and needs only Solid:
no Radix, no Tailwind, no icon package. Slots for the content, CSS variables for the look, plain elements underneath.

![The demo page](docs/dark.png)

- **Light.** You load what you name: a `Card` is 5 kB of script, a `Select` 10 kB, all of it 39 kB and 12 kB of styles (gzip, without Solid).
  A page with 23 common blocks weighs 36 kB with its framework, the same page 85 kB with SolidUI and 194 kB with shadcn/ui.
- **Fast.** A slot is built once, a change of one number moves one text node, long lists and tables mount what is in view.
  [Measured block by block](bench/elements/RESULTS.md): built in half the time shadcn/ui needs, opened in a third. The page also says where the kit loses.
- **One set of parts.** The bell opens a `Popover` with a `Card` with `Row`s. A chat bubble is a `Card`. A date field is a `Field`, a `Popover` and a `Calendar`.
- **Yours.** Every block takes your class, style, `ref`, handlers and `data-*`; inner elements take them through `parts`. Four looks are ready, a new one is a handful of variables.
- **Any state.** Blocks take values and functions: signals, `createStore`, [Solid Signal Store](https://github.com/adsqx/solid-signal-store) or a query library. None is required.

## Install

```sh
npm install 'git+https://github.com/adsqx/solid-kit.git' solid-js
```

The package ships its TSX source, so the page compiles it with its own `vite-plugin-solid` (also for a server and hydration).

```tsx
import "@adsq/solid-kit/tokens.css";  // or define the same variables yourself
import { Badge, Card, KitButton, Stat } from "@adsq/solid-kit";

export const Balance = () => <Card eyebrow="Account" title="Balance" actions={<Badge tone="up">+3.1%</Badge>} footer="Updated a second ago">
  <Stat label="Total" value="28,570" unit="USDT" size="l"/>
  <KitButton look="solid">Add money</KitButton>
</Card>;
```

## Blocks

| For | Blocks |
|---|---|
| Surfaces | `Card`, `CardHeader`, `FoldCard`, `Fold`, `Accordion`, `Separator`, `AspectRatio`, `ScrollArea`, `Split`, `Carousel`, `Prose` |
| Over the page | `Dialog`, `AlertDialog`, `Sheet`, `Popover`, `HoverCard`, `Tooltip`, `Toaster` with `toast()`, `Notifications` |
| Actions | `KitButton`, `KitLink`, `ButtonGroup`, `Toggle`, `ToggleGroup`, `ActionMenu`, `SubMenu`, `ContextMenu`, `Menubar`, `Command`, `CommandDialog` |
| Forms | `TextField`, `TextAreaField`, `SelectField`, `Select`, `Combobox`, `DatePicker`, `Calendar`, `Checkbox`, `Switch`, `RadioGroup`, `Segments`, `Slider`, `CodeField`, `InputGroup`, `Field`, `FormField`, `Questionnaire` |
| Data | `DataTable`, `VirtualList`, `Table`, `Rows`, `Row`, `Facts`, `Fact`, `Stat`, `Each`, `Pagination` |
| Charts | `LineChart`, `BarChart`, `Sparkline`, `RingDial`, `DotMeter`, `DotStrip` |
| Chat | `ChatLog`, `Bubble`, `ChatInput`, `Trace`, `TraceStep`, `CodeBlock`, `Attachment` |
| Ways around | `Sidebar`, `NavMenu`, `NavItem`, `NavGroup`, `Tabs`, `Breadcrumb` |
| Values and states | `Badge`, `StatusDot`, `Kbd`, `Avatar`, `Coin`, `Alert`, `Message`, `Empty`, `Progress`, `Spinner`, `Skeleton`, `Wait` |

`npm run demo` shows every one of them. [CUSTOMIZATION.md](CUSTOMIZATION.md) has the table from shadcn/ui names to these, the
variables, and recipes for Tailwind, a store and Chat Maker.

`Coin` reads its pictures from the page: serve the `coins` folder of this package under `/coins/`, or pass `path`.

## Look

```tsx
import "@adsq/solid-kit/tokens.css";
import "@adsq/solid-kit/skins.css";  // neutral, terminal, soft
import { Card } from "@adsq/solid-kit";

export const Page = () => <main data-theme="light" data-skin="neutral">
  <Card title="Sharper" style={{ "--kit-radius": "4px", "--kit-pad": "2rem" }}/>
</main>;
```

`data-theme` and `data-skin` work on the page or on any part of it. A variable set on any element holds for everything inside.

## Development

```sh
npm install
npm run demo          # every block on one page
npm test              # types, styles, the examples in these files, build of the demo
npm run test:browser  # every block in Chromium, desktop and phone, and the server with hydration
```

`CHROMIUM_PATH` picks a browser that is already there. The [element bench](bench/elements/README.md) measures each block alone and next to
shadcn/ui and SolidUI; the [dashboard lab](bench/dashboards/README.md) measures whole pages.

MIT. Coin marks have their own licences, see `coins/LICENSE.txt`.
