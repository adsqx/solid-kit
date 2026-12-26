# Angular Kit

Standalone Angular 20.3 to 22 components and attribute directives. The Angular entry uses Angular Core and Common plus the kit’s own code. It shares the Solid styles, market symbols and date formatting. An application can use Angular Signal Store, an observable or plain component fields. This adapter does not create application signals.

## Install and import

In an Angular 20.3 to 22 app with Core and Common installed, install the standalone preview package. It ships partial-Ivy output for the Angular linker.

```sh
npm install https://angularkit.adsq.work/downloads/adsq-angular-kit-0.2.0.tgz
```

Add the two imports to a global stylesheet. A skin is one more sheet: `@import "@adsq/angular-kit/skins/elegant.css";` and `data-skin="elegant"` on the page or on a part of it. [The skins](../../README.md#look).

```css
@import "@adsq/angular-kit/tokens.css";
@import "@adsq/angular-kit/styles.css";
```

`styles.css` is every part. For less, import the sheets of the parts in use instead, next to `tokens.css`:

```css
@import "@adsq/angular-kit/styles/button.css";
@import "@adsq/angular-kit/styles/window.css";  /* DataTable and VirtualList */
```

A sheet is named after the group of the part: `select` has `Select` and `Combobox`, `calendar` has `DatePicker`, `data` has `Table` and `Rows`, `choice` the boxes and switches,
`values` the values. The list is [`styles/`](styles). Script needs nothing: the Angular compiler drops what a template does not use, and each part is a module of its own, so what only a lazy page uses stays out of the first one.
From the Git package the same sheets are `@adsq/solid-kit/angular/styles/*.css`. [Weight against Angular Material](../../bench/sizes/README.md).

```ts
import { ChangeDetectionStrategy, Component } from "@angular/core";
import { Badge, Card, KitButton, Stat } from "@adsq/angular-kit";

@Component({
  selector: "account-balance",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Badge, Card, KitButton, Stat],
  template: `
    <section kitCard title="Balance" eyebrow="Account" actions>
      <span kitActions kitBadge tone="up">+3.1%</span>
      <kit-stat label="Total" [value]="balance" unit="USDT" size="l"/>
      <button kitButton look="solid" (click)="balance = balance + 10">Add 10</button>
      <small kitFooter>Local demo</small>
    </section>
  `
})
export class Balance { balance = 28570; }
```

Bind state with inputs and outputs, for example `[value]="currency" (valueChange)="choose($event)"`, or use `[(value)]` with a writable field. For an external store, subscribe to the fields a view reads, update the corresponding inputs and call `markForCheck()` when the callback runs outside template events. Release subscriptions with `DestroyRef`. Replace collections immutably, keep callback references stable and use unique row keys.

## Large datasets

```ts
import { ChangeDetectionStrategy, Component, Input } from "@angular/core";
import { DataTable, VirtualList, type Column } from "@adsq/angular-kit";

type Quote = { symbol: string; price: number };

@Component({
  selector: "market-data",
  imports: [DataTable, VirtualList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <kit-data-table label="Quotes" [rows]="rows" [by]="key" [columns]="columns"
      height="300px" [rowHeight]="44"/>
    <kit-virtual-list label="Watchlist" [of]="rows" [by]="key" [size]="36" height="200px">
      <ng-template let-row let-index="index">
        <li>{{index + 1}}. {{row.symbol}}</li>
      </ng-template>
    </kit-virtual-list>
  `
})
export class Markets {
  @Input() rows: readonly Quote[] = [];
  readonly key = (q: Quote) => q.symbol;
  readonly columns: Column<Quote>[] = [
    { id: "pair", head: "Pair", cell: q => q.symbol },
    { id: "price", head: "Price", cell: q => q.price, sort: q => q.price }
  ];
}
```

Both views use fixed row heights. Four-row scroll increments and overscan keep most pixel movements outside Angular change detection. A keyed row survives immutable replacement while it remains in view. Tables accept a cell `template` for rich content, `hidden` column IDs, a `selected` set with `selectedChange`, and `pageSize` as an alternative to `height`. Sorting is local until a `sortChange` listener takes control. Null, undefined and NaN sort last in both directions. Use a variable-height scroller for wrapped chat messages.

## API guide

Import the names directly from `@adsq/angular-kit`. For most components the tag is `kit-` plus the kebab-case name. Attribute selectors keep the original native control and its browser behavior.

| Area | Components and conventions |
| --- | --- |
| Surfaces | `Card`, `CardHeader`, `details[kitFold]`, `details[kitFoldCard]`, `Accordion`, `Separator`, `ButtonGroup`, `AspectRatio`, `ScrollArea`, `Prose`, `Split` (project the first pane with `kitFirst`), `Carousel` |
| Decoration | `[kitSticker]` (it can be moved about), `kit-stamp`, `mark[kitMarker]`, `kit-marquee` with an `ng-template`, `[kitFan]` |
| Values | `Stat`, `Badge`, `StatusDot`, `kbd[kitKbd]`, `Avatar`, `Coin`, `Alert` (listen to `dismiss` to get a button that closes it), `Message`, `Empty`, `Progress`, `Spinner`, `Skeleton`, `Wait`. Serve packaged coin marks under `/coins/` or set `path`. |
| Records | `ul[kitRows]`, `li[kitRow]` (with `kitLead`, `kitValue`, `kitDetail` and `kitActions` inside), `dl[kitFacts]`, `div[kitFact]`, `Table` surrounding your own table, `Each`, `DataTable`, `VirtualList`, `Tree`, `Pagination` |
| Charts | `LineChart` takes time-ordered `{time,value}` points with epoch milliseconds. Pixel thinning preserves local extrema. The pointer uses binary search. `Sparkline`, `RingDial`, `BarChart`, `DotMeter` and `DotStrip` share the theme. |
| Fields | `Field` / `FormField`, `InputGroup`, `TextField`, `TextAreaField`, `SelectField`, `Select`, `Combobox`, `CodeField`, `Slider`, `RangeSlider`, `NumberField`, `ColorField`, `TagsInput`, `FileDrop`, `RadioGroup`, `Checkbox`, `Switch`, `Segments`, `ToggleGroup`, `Questionnaire`. Use `checkedChange` on checkboxes and switches. A selection array activates multi-select. Observing `query` delegates search to the app. |
| Dates | `Calendar` and `DatePicker` accept `[(value)]` for a single ISO day or `[(range)]` for an object initialized to `{}`. Supply `min`, `max`, `off`, `locale` and `weekStart` as needed. Without `locale` they and `LineChart` use the nearest `lang` of the page. |
| Actions | `button[kitButton]`, `a[kitLink]`, `button[kitToggle]`, `ActionMenu` (`triggerLook="icon"` shows only the icon in `kitTrigger`), `ContextMenu` with a `kitTarget`, `SubMenu`, `Menubar`, `button[kitMenuItem]`, `button[kitMenuCheck]`, `[kitMenuGroup]`, `[kitMenuLabel]`, `[kitMenuLine]`, `Command` and `CommandDialog` |
| Layers | `Dialog`, `Sheet`, `AlertDialog` take `[(open)]`. `Popover`, `HoverCard`, `Tooltip` use a projected `kitTrigger`. Put their content in `<ng-template kitContent>` (import `PopoverContent`) and it is built at the first opening; without it Angular builds it with the page. `Notifications`, `Toast`, `Toaster` and `toast()` support local notifications. Call `toast` in browser event handlers; `actions: [{ label: "Undo", run }]` puts buttons in it. |
| Navigation | `Tabs`, `TabsList`, `button[kitTabsTrigger]` and `TabsPanel` match by `value`. `Sidebar`, `nav[kitNavMenu]`, `a[kitNavItem]`, `button[kitNavItem]`, `NavGroup`, `Breadcrumb` and `Stepper` work with native links. |
| Chat | `ChatLog`, `Bubble`, `ChatInput` with `valueChange`, `send`, `stop` and `key`, `Trace`, `li[kitTraceStep]`, `CodeBlock`, `Attachment` |
| Icons | Import `Icon` and the path constants you use. Example markup is `<svg [kitIcon]="path"/>`, with `path = SearchIcon` in the component. |

### Differences from Solid

Use native events, attributes, CSS variables and Angular content projection in place of JSX render props and per-element `parts`; `Tree`, `Trace`, `Calendar` (`dayTemplate`), `Select`, `Combobox` and `Command` (`itemTemplate`) take an `ng-template` for custom rows and days; content inside `kit-command` or `kit-command-dialog` is its footer. Fields expose common input properties. Use a native control inside `kit-field` for custom attributes, Angular Forms directives or a CVA. Native dialogs keep projected content mounted while closed. Toast stacks are browser-local; they move into an open modal and back. `styles.css` includes all component styles; `styles/<component>.css` one component's. Test your own SSR/hydration path and assistive technologies separately.

## Reproduce the measurements

Run from the repository root with Node 24, dependencies installed and a Chromium executable available to Playwright. Set `CHROMIUM_PATH` to choose another Chromium binary.

```sh
npm run test:angular
npm run bench:angular
BENCH_PORT=4175 npm run bench:angular
```

The last command serves the local benchmark at http://127.0.0.1:4175. Choose **Run benchmark**. Without a port, the script runs desktop and phone-width Chromium checks, fails on browser errors and closes the server. It checks row identity and focus, sorting, selection, scrolling, chart navigation, nested Escape handling, tabs, select, search, validation, message entry, menu, toast and leap-day navigation.

The fixture uses Angular 20.3.26, zoneless change detection, full AOT compilation, the Angular linker and minified esbuild output. Measurements are median milliseconds per synchronous update across seven batches after two warm-ups. A batch performs 500 stat updates, 40 immutable array replacements or 10 chart series replacements. Each update includes explicit change detection. Paint, layout and network latency are outside these timings. The compressed fixture includes Angular, the benchmark and its imported blocks.

One local headless Chromium 158.0.8127.0 run measured the following. Both widths used the same host CPU. Phone width does not emulate phone hardware.

| Width | Stat update | Copy 10,000 rows and replace one quote | Copy and redraw 50,000 points | Mounted table / list rows |
| --- | ---: | ---: | ---: | ---: |
| 1280 px | 0.0098 ms | 0.0875 ms | 0.90 ms | 20 / 20 |
| 390 px | 0.0152 ms | 0.1100 ms | 1.41 ms | 20 / 20 |

What a part weighs is in [bench/sizes](../../bench/sizes/README.md). Timing depends on build tools and hardware.
