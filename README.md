# Solid Kit

Typed building blocks for dashboards and chat. The root entry targets Solid. [React 19](adapters/react/README.md) and [Angular 20.3 to 22](adapters/angular/README.md) have separate entry points, optional peers, and a shared set of styles, formatters and sorting rules. The adapter guides list differences in behavior. Git installation compiles the Angular entry, so allow prepare scripts even in a Solid-only app.

## Component docs

[Solid Kit](https://solidkit.adsq.work/) · [React Kit](https://reactkit.adsq.work/) · [Angular Kit](https://angularkit.adsq.work/)

**For coding agents:** every part with its properties, types and one line on its use, in one file of about 34 kB: [Solid](llms/solid.txt), [React](llms/react.txt), [Angular](llms/angular.txt). The catalogs serve it at `/llms.txt`.

Each catalog uses the same inventory and includes native previews, examples and API references. [Build the catalogs from this checkout](showcase/README.md). Each site’s installation guide provides its own preview package, with root imports from `@adsq/solid-kit`, `@adsq/react-kit` or `@adsq/angular-kit`. The original Git package’s adapter subpaths remain supported.

![The demo page](docs/dark.png)

- **Small.** A part brings its own script and styles and little else: a select is 11 to 13 kB, a data table 8 to 10 kB, gzip, without the framework. [Size](#size).
- **Solid rendering.** A slot is built once, a change of one number moves one text node, long lists and tables mount what is in view.
  [Measured block by block](bench/elements/RESULTS.md): built in half the time shadcn/ui needs, opened in a third. The page also says where the kit loses.
- **One set of parts.** The bell opens a `Popover` with a `Card` with `Row`s. A chat bubble is a `Card`. A date field is a `Field`, a `Popover` and a `Calendar`.
- **Yours.** Every block takes your class, style, `ref`, handlers and `data-*`; inner elements take them through `parts`. Four looks are ready, a new one is a handful of variables.
- **Any state.** Blocks take values and functions: signals, `createStore`, [Solid Signal Store](https://github.com/adsqx/solid-signal-store) or a query library. None is required.

## Live ranking in Solid

Use `RankedTable` for frequent reordering of fully mounted rows. Give every record a unique, stable key. The row callback and optional fallback each return one stable `tr`. Read the accessor inside the row to receive replacements under the same key. For fragments use `Table` with `Each`. For long, partially visible lists choose windowing.

```tsx
import { RankedTable, sortRows } from "@adsq/solid-kit";

type Quote = { symbol: string; price: number };
export function Prices(props: { quotes: readonly Quote[] }) {
  return <RankedTable label="Quotes" by={q => q.symbol}
    of={sortRows(props.quotes, q => q.price, true)}
    head={<tr><th>Market</th><th>Price</th></tr>}>
    {q => <tr><td>{q().symbol}</td><td>{q().price}</td></tr>}
  </RankedTable>;
}
```

### Browser benchmarks

**240 mounted rows · 32 updates · 40 changed values per update.** Each time is the median renderer task duration for the full replay in Chromium 158, in milliseconds. Lower is better. A and B are independent runs of ten rotating blocks per profile. The phone profile emulates a Pixel 7 on the desktop host.

| Implementation | Desktop A / B (ms) | Phone A / B (ms) | Rows moved | Blur events |
|---|---:|---:|---:|---:|
| **Solid Kit · RankedTable** | **327 / 459** | **463** / 503 | **1,280** | **0** |
| Svelte | 405 / 530 | 543 / **485** | 1,296 | 16 |
| SolidUI | 452 / 567 | 502 / 600 | 1,968 | 32 |
| React · shadcn | 658 / 831 | 824 / 649 | 3,232 | 16 |
| Solid Kit · 0.2 For strategy | 538 / 698 | 638 / 594 | 1,968 | 32 |

The ranked path moved **35% fewer rows** than the previous strategy, reaching the minimum for these inputs. All five kept the selected row focused after each commit. Only the ranked path avoided transient blur. Compared with Svelte, it finished sooner in 13 of 20 desktop pairs and 9 of 20 phone pairs. Layout remains the main cost on the phone profile.

[Method, raw traces, CPU and p95 frames](bench/dashboards/RANK.md) · [Component comparisons](bench/elements/RESULTS.md) · [When to use moveBefore](bench/dashboards/RANK.md#when-to-use-movebefore)

To reproduce, run `npm ci`, `npm --prefix bench/dashboards ci`, then `npx playwright install chromium` or set `CHROMIUM_PATH`. Use `npm run bench:rank` for CDP measurements or `npm run bench:browser` to try the dashboards interactively. The React/shadcn fixture is an external comparison. The React Kit has its own `npm run bench:react` and `npm run bench:react:browser`, and Angular Kit has `npm run bench:angular`.

## Install for Solid

```sh
npm install 'git+https://github.com/adsqx/solid-kit.git' solid-js@1
```

For a site with its own complete stylesheet, add `solidKitUnstyled()` from `@adsq/solid-kit/vite` to Vite plugins. [Styling options](CUSTOMIZATION.md) include a CSS layer for partial overrides.

The package ships its TSX source, so the page compiles it with its own `vite-plugin-solid` (also for a server and hydration).
On Solid 2 it is the same source: install `solid-js@2 @solidjs/web@2 @solidjs/vite-plugin` and name the condition `solid-2`, in Vite as
`resolve: { conditions: ["solid-2", ...defaultClientConditions] }` (for a server also `ssr.resolve.conditions` with `defaultServerConditions`)
and in `tsconfig.json` as `"customConditions": ["solid-2"]`. There `classList` is an object in `class`, and `aria-` attributes take `"true"` and `"false"`.
Data may come from an async memo: put the block under `<Loading>` and give a `DataTable` `loading={isPending(rows)}`. A write in an `action` waits for its end, so a
`Dialog` opened there comes late: open it with `createOptimistic` or before the action. `toast()` speaks at once anywhere.
With Vite or Rollup an import from the root costs what you use, styles included. esbuild keeps every style sheet the root reaches,
so there import by module: `@adsq/solid-kit/components/card`, `@adsq/solid-kit/react/card`.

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
| Forms | `TextField`, `TextAreaField`, `NumberField`, `ColorField`, `TagsInput`, `FileDrop`, `SelectField`, `Select`, `Combobox`, `DatePicker`, `Calendar`, `Checkbox`, `Switch`, `RadioGroup`, `Tiles` (cards to choose from), `Segments`, `Slider`, `RangeSlider`, `CodeField`, `InputGroup`, `Field`, `FormField`, `Questionnaire` |
| Data | `RankedTable`, `DataTable`, `Tree`, `VirtualList`, `Table`, `Rows`, `Row`, `Facts`, `Fact`, `Stat`, `Each`, `Pagination` |
| Charts | `LineChart`, `BarChart`, `Sparkline`, `RingDial`, `Track` (a route), `DotMeter`, `DotStrip` |
| Chat | `ChatLog`, `Bubble`, `ChatInput`, `Trace`, `TraceStep`, `CodeBlock`, `Attachment` |
| Ways around | `Sidebar`, `NavMenu`, `NavItem`, `NavGroup`, `Tabs`, `Breadcrumb`, `Stepper` |
| Decoration | `Sticker` (it can be moved about), `Stamp`, `Marker`, `Marquee`, `Fan` |
| Values and states | `Badge`, `StatusDot`, `Kbd`, `Avatar`, `Coin`, `Alert`, `Message`, `Empty`, `Progress`, `Spinner`, `Skeleton`, `Wait`, `Loader` |

`npm run demo` shows every one of them.

- **Language of dates.** `Calendar`, `DatePicker` and `LineChart` take `locale`; without it the nearest `lang` of the page, then the browser's.
- **What a day draws** with `renderDay` is read after its date. Put `aria-hidden` on what is only for the eyes, such as the number.
- **A narrow place.** `Sidebar` takes a media query in `narrow`, or a number: the width in pixels of the place it stands in.
- **Buttons in rows.** `even` on `Segments` and `ToggleGroup` makes the rows about the same length, so none is left alone in the last one.
- **Time of a step.** Give a step of `Trace` that waited for a yes `waited`, in milliseconds: it is not counted as work.

 [CUSTOMIZATION.md](CUSTOMIZATION.md) has the table from shadcn/ui names to these, the
variables, and recipes for Tailwind, a store and Chat Maker.

`Coin` reads its pictures from the page: serve the `coins` folder of this package under `/coins/`, or pass `path`.

## Size

One working component, script and styles together, kB gzip, framework not counted. esbuild, production, 25 December 2026.

| | Solid Kit | Solid, others | React Kit | Radix | MUI | Angular Kit | Material |
|---|---:|---:|---:|---:|---:|---:|---:|
| Button | 2.5 | 1.6 Kobalte | 2.2 | | 40.0 | 2.9 | 13.2 |
| Card | 3.5 | | 2.6 | | 35.6 | 3.7 | 5.2 |
| Dialog | 6.7 | 9.5 Kobalte | 5.6 | 18.1 | 49.9 | 7.0 | 34.5 |
| Select | 12.8 | 30.5 Kobalte | 10.6 | 36.2 | 61.0 | 12.1 | 43.9 |
| Combobox | 12.8 | 32.3 Kobalte | 10.6 | | 81.6 | 12.3 | 43.1 |
| Tabs | 3.0 | 11.1 Kobalte | 2.5 | 10.1 | 43.5 | 3.3 | 24.8 |
| Data table | 10.0 | 14.4 TanStack | 8.1 | | 228.4 | 10.0 | 74.0 |
| Date picker | 12.6 | 45.3 Ark UI | 10.4 | | 133.4 | 12.1 | 66.9 |
| All eight in one app | 26.7 | | 21.9 | | 286.9 | 28.3 | 127.7 |

Kobalte, Radix and TanStack ship no styles, so their figures are before any look; Kobalte's button is lighter than the kit's for
that reason. The libraries do not do the same things: MUI's table is its Data Grid. react-aria, react-day-picker, versions, the
code of every app and how to run it: [bench/sizes](bench/sizes/README.md).

## Look

```tsx
import "@adsq/solid-kit/tokens.css";
import "@adsq/solid-kit/skins/elegant.css";  // only the skin you use
import { Card } from "@adsq/solid-kit";

export const Page = () => <main data-theme="light" data-skin="elegant">
  <Card title="Sharper" style={{ "--kit-radius": "4px", "--kit-pad": "2rem" }}/>
</main>;
```

`data-theme` and `data-skin` work on the page or on any part of it. A variable set on any element holds for everything inside.

| Skin | What it is | CSS, gzip | Fonts, fetched when used |
|---|---|---:|---|
| `elegant` | A private bank: bottle green, brass, the double frame of a certificate, guilloche | 1.8 kB | Instrument Serif, Instrument Sans, 51 kB |
| `fintech` | A young bank: heavy grotesk, ink and one loud colour, badges like stickers. Lime, or `data-tint="magenta"`, `sun`, `graphite`, `cobalt`, `coral`, `violet` | 1.8 kB | Hanken Grotesk, 35 kB |
| `future` | An instrument panel: cut corners, a drafting grid, signal orange | 1.7 kB | Oxanium, 14 kB |
| `vintage-cinema` | A pastel title card: slanted lettering, ink lines, ticket badges | 1.8 kB | Shrikhand, Jost, 43 kB |
| `gazette` | The front page of a daily: condensed headlines, double rules, one overprinted blue | 1.7 kB | League Gothic, Source Serif 4, 61 kB |
| `play` | A learning app: chunky keys that go down, sun, sky and coral | 1.6 kB | Baloo 2, 33 kB |
| `nitro` | Heat on the dark: wide black lettering, magenta and acid yellow at night, coral, orange and indigo on lilac by day. `data-tint` works on the page or on one card: `acid`, `violet`, `teal`, `sun`, `mono` | 2.4 kB | Archivo, Kode Mono, 68 kB |
| `hud` | The menu of a game: black, corner marks, lime for what is chosen, cyan for small labels, magenta for the one button that starts something | 2.0 kB | DejaVu Sans, Ubuntu Sans Mono, 46 kB |
| `neutral` | Close to the default of shadcn/ui | 0.8 kB | |
| `soft` | Round and warm | 0.8 kB | |
| `terminal` | Green on black | 0.7 kB | |

A skin draws its words in a system font, stretched to the size of its own, until the typeface arrives. So the page does not jump: our test page has a layout shift of 0.000 in all eight skins that bring one.

![fintech in magenta, sun, graphite, cobalt and coral](docs/fintech-tints.webp)

A skin is one file of variables, so it adds no rule to any block, and a skin inside another one looks as it does alone. Words have a contrast of at least 4.5:1 in both themes; a test holds that.
Each of these files works by itself; `skins.css` has the last three together. [Make your own](CUSTOMIZATION.md#a-skin-of-your-own).

A page with the same 23 elements, framework included, min + gzip ([method and every element](bench/elements/RESULTS.md)):

| | Script | CSS | Together | One more look |
|---|---:|---:|---:|---|
| **Solid Kit** | **25.7 kB** | 10.3 kB | **36.1 kB** | 0.7 to 2.4 kB, fetched when a page asks for it |
| SolidUI | 79.0 kB | **5.5 kB** | 84.6 kB | your own colour tokens |
| shadcn/ui (React) | 184.1 kB | 10.3 kB | 194.4 kB | your own colour tokens, or another style in place of the components |
| daisyUI (classes only) | none | 12.0 kB | | about 0.2 kB a theme: colours, radii and depth, all in one sheet |

SolidUI has the smallest stylesheet and daisyUI the smallest theme. daisyUI has no script, so a combobox, a command menu or a sorted table is yours to write.

[`templates/`](templates) has seven whole pages made of the kit: a bank, a front page, a chat, a console, a board of widgets, settings and a sign-in. Copy one and pick a skin. `npm run templates` shows them:
`?page=landing&skin=fintech&theme=dark`.

## Development

```sh
npm install
npm run demo          # every block on one page
npm test              # types, styles, the examples in these files, build of the demo
npm run test:browser  # every block in Chromium, desktop and phone, and the server with hydration
```

`CHROMIUM_PATH` picks a browser that is already there. The [element bench](bench/elements/README.md) measures each block alone and next to
shadcn/ui and SolidUI; the [dashboard lab](bench/dashboards/README.md) measures whole pages.

MIT. Coin marks have their own licences, see `coins/LICENSE.txt`; so do the fonts of the skins, see `src/skins/fonts`.
