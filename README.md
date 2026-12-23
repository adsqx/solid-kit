# Solid Kit

Reusable SolidJS blocks: slots for the content, CSS variables for the look. No class names to learn, no theme object,
no runtime styling. One stylesheet, plain elements, keyboard and screen reader support built in.

![Every block on one page](docs/dark.png)

## Install

```sh
npm install 'git+https://github.com/adsqx/solid-kit.git' 'git+https://github.com/adsqx/solid-signal-store.git' solid-js
```

The package ships its TSX source, so the page compiles it with its own `vite-plugin-solid` (also for SSR).

```tsx
import "@adsq/solid-kit/tokens.css";  // or define the same variables yourself
import { Card, Badge, Stat, KitButton } from "@adsq/solid-kit";

<Card eyebrow="Account" title="Balance" actions={<Badge tone="up">+3.1%</Badge>} footer="Updated a second ago">
  <Stat label="Total" value="28,570" unit="USDT" size="l"/>
  <KitButton look="solid">Add money</KitButton>
</Card>
```

## Blocks

| Block | What it is for |
|---|---|
| `Card`, `CardHeader`, `FoldCard` | A surface with slots: `eyebrow`, `title`, `hint`, `actions`, `footer`. Tones: plain, raised, glass, ghost, accent |
| `Popover` | A panel anchored to its trigger; Escape, outside press and lost focus close it, focus goes back |
| `Dialog` | A window over the page on the native `<dialog>`; Escape closes it, focus goes back, on a phone it rises from the bottom edge |
| `Toast` | What has just happened, floating over any page, with a slot for actions |
| `Field`, `Segments`, `Slider` | Label and hint around any control; one choice of a few; a number picked by dragging |
| `KitButton`, `KitLink` | solid, soft, quiet, icon, chip, tile, text |
| `Each` | A list of live data: `by` names a row, the row stays in the page and only its numbers change, so a press or the focus is never lost |
| `Table`, `Rows` / `Row`, `Facts` / `Fact` | Records that lay themselves out by their own width (container queries), not by the window |
| `Stat`, `Badge`, `StatusDot`, `Message`, `Empty`, `Wait` | Values and states |
| `DotMeter`, `DotStrip` | Dotted meter: progress, two sides, or a place in a range |
| `LineChart` | SVG line with an area, base line, crosshair, arrow keys and a readout |
| `RingDial` | Thin ring with one arc per share and a slot in the middle |
| `Coin`, `Avatar` | Round marks. Serve the `coins` folder of this package under `/coins/`, or pass `path` |

## Look

Colours come from the page. `src/tokens.css` lists them all (`--ink`, `--muted`, `--accent`, `--sheet`, `--card-fill` …) with
a dark and a light set; `data-theme="light"` works on the whole page or on a part of it. One block is changed with its own
variables, on the block or on any parent:

```tsx
<Card style={{ "--kit-radius": "8px", "--kit-pad": "2rem" }} title="Sharper"/>
```

`--kit-pad`, `--kit-gap`, `--kit-radius`, `--kit-fill`, `--kit-line`, `--kit-shadow`, `--kit-tint`, `--kit-ring-size`,
`--kit-coin`, `--kit-avatar`, `--kit-field-radius`, `--kit-height`.

Dates in `LineChart` follow `<html lang>`.

## Development

```sh
npm install
npm run demo   # every block on one page
npm test       # types, assets and styles, build of the demo
```

MIT. Coin marks have their own licences, see `coins/LICENSE.txt`.


### Native text fields

`TextField` is a labeled native input for text/search/email/password/tel/URL.
`hint` and `error` are linked to the input automatically, including when either changes; caller-provided `aria-describedby` is preserved.
Pass native props (including `ref`, `class`, `style`, `required`, and `onInput`) to the input and `rootClass` for the field wrapper. The base `Field` remains available for custom controls.

```tsx
<TextField label="Filter accounts" type="search" value={query()}
  hint="Enter a city name." onInput={e => setQuery(e.currentTarget.value)} />
```

[Dashboard comparison lab](bench/dashboards/README.md): build the same analytics and operations workflows with Solid Kit or React + shadcn/ui, switch skins, and replay the browser checks.

See [native props, part hooks, recipes and limits](CUSTOMIZATION.md) for reuse across themes.
