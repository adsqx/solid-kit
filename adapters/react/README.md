# Solid Kit for React 19

Import components from `@adsq/solid-kit/react` and the theme from `@adsq/solid-kit/tokens.css`. The package ships typed TSX. Use a bundler with automatic React JSX support and CSS imports. The React entry has no runtime dependency on Solid or Angular.

For Vite projects serving dependency TSX directly, include `optimizeDeps: { include: ["react-dom"] }` in the Vite config. This prebundles the CommonJS portal API used by `Toaster`, even when the application entry imports only `react-dom/client`.

```tsx
import "@adsq/solid-kit/tokens.css";
import { Badge, Card, DataTable, type Column } from "@adsq/solid-kit/react";

type Quote = { symbol: string; price: number };
const key = (row: Quote) => row.symbol;
const columns: Column<Quote>[] = [
  { id: "symbol", head: "Pair", cell: row => row.symbol },
  { id: "price", head: "Price", cell: row => row.price, sort: row => row.price },
];

export function Market({ rows }: { rows: readonly Quote[] }) {
  return <Card title="Market" actions={<Badge>{rows.length}</Badge>}
    parts={{ title: { className: "heading" } }} style={{ "--kit-pad": "1rem" }}>
    <DataTable label="Quotes" rows={rows} by={key} columns={columns}
      height="22rem" rowHeight={44}/>
  </Card>;
}
```

With a store, keep the subscription in the smallest component that reads the data. A controlled field can subscribe to one path and write to the same path in its event handler.

```tsx
import { createStore, useStorePath } from "@adsq/react-signal-store";
import { TextField } from "@adsq/solid-kit/react";

const makeStore = () => createStore({ query: "" });

export function Search({ api }: { api: ReturnType<typeof makeStore> }) {
  const query = useStorePath(api, ["query"]);
  return <TextField type="search" label="Find a pair" value={query}
    onChange={event => { api.state.query = event.currentTarget.value; }}/>;
}
```

## API and behavior

The [main catalog](../../README.md#blocks) covers the available surfaces, controls, navigation, chat, overlays and charts. The [React entry](index.tsx) lists every public name. The shared styles support `data-theme`, `data-skin`, custom properties and the same part names. Use `className`, camelCase DOM events, `htmlFor`, `autoFocus` and React 19 refs. The standalone `Field` accepts `htmlFor`. For `TextField`, `FormField` and friends, pass an optional `id` and the label, hint and error IDs are wired automatically.

- `Each`, `RankedTable` and `VirtualList` render with `(row, index)`. Column `cell` and `rowProps` receive the record directly. Supply stable, unique keys. React reconciles the order and restores focus. Reuse unchanged record objects, columns and render callbacks so memoized rows can skip work.
- The exported `sortRows` helper and `DataTable` support stable sorting with blank values last. `DataTable` adds controlled selection, hidden columns, pages or a fixed-height window. A scroll window takes precedence over pagination. Use a fixed CSS row height for windowed content. For variable-height conversations, use a measured list.
- `useMedia(query)` returns a boolean. `useWindow(ref, count, size, overscan)` returns a half-open index pair. These hooks replace Solid’s `createMedia` and `createWindow`.
- `Dialog` and `Sheet` are controlled. `Popover` can also manage its own open state. The browser handles modal focus and the top layer. Panels unmount immediately on close. Use a modern browser with dialog, popover and ResizeObserver support. Toast notifications use one `Toaster` per page. Call `toast` from client events.
- `LineChart` expects ascending epoch milliseconds. It computes a bounded SVG path for the measured width and looks up the nearest original value by binary search. The server renders a placeholder until the browser measures the container. Calendar day cells appear after hydration. Supply a locale for consistent date labels.
- `Coin` embeds BTC, ETH and SOL. Serve the package’s `coins` directory under `/coins/` or specify `path`. No external requests are needed for icons.

## Reproduce the checks

From the repository root with development dependencies installed, run the following. Chromium may be supplied via `CHROMIUM_PATH`.

```sh
npm run test:react
npm run test:react:browser
npm run bench:react
npm run bench:react:browser
```

The first command checks strict TypeScript, acceptance and rejection fixtures, server rendering of the shared component catalog, accessible IDs, sorting and a bounded 100,000-item list. The browser runner hydrates server markup on desktop and a Pixel 7 emulation. It checks DOM identity, form values, accent-insensitive filtering, date traversal, nested Escape handling, menu keys, tabs, chat, chart readout, scrolling, focus and cell render counts.

### Bundle measurements

One local esbuild production run, minified ES2022, gzip level 9, React and React DOM external. The component barrel retained all shared component CSS in this build. Tokens and optional skins are separate.

| Imports | JS bytes gzip | CSS bytes gzip |
| --- | ---: | ---: |
| KitButton | 277 | 12,622 |
| Card, Badge, Stat | 905 | 12,622 |
| Select | 5,359 | 12,622 |
| DataTable | 3,529 | 12,622 |
| LineChart | 2,089 | 12,622 |
| All exports | 28,704 | 12,622 |

### Browser measurements

One local headless Chromium run with a production React build and 1,000 mounted rows. Each iteration updated one price and reversed the array. After 10 warmups the runner recorded 40 synchronous updates per case. Times include React reconciliation and DOM commit. Paint and frame delivery are outside the measurement. The second sample also includes making the reversed array. Phone figures use browser emulation on the same host.

| Scenario | Desktop median / p95 | Phone median / p95 |
| --- | ---: | ---: |
| One changed price | 0.8 / 1.5 ms | 0.8 / 1.8 ms |
| Reverse all rows | 18.7 / 44.1 ms | 19.1 / 34.0 ms |

The runner checks that one update invokes one cell renderer, a reversal invokes zero and the focused button survives. Moving 1,000 DOM rows can exceed one frame at 60 Hz. For frequent full reorders, bound the mounted rows with `height`. Run the scripts on the target hardware before setting a performance budget.
