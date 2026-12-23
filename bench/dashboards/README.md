# Dashboard parity lab

Two runnable client applications, **not** a port of a production site. Open either one to explore the region analytics and operations queue, change from the rounded paper design to the compact dark terminal, filter by city, sort by units, open account details and update the live table. All records are deterministic fixtures, not real customers or prices. Neither demo needs credentials or calls a backend.

## Run

Node 24. Install this lab's isolated lockfile; its peer dependencies do not go into the kit's production package.

```sh
cd bench/dashboards
npm ci
npm run dev:solid  # or: npm run dev:react
# Production builds + browser verification
npm run build
npx playwright install chromium
npm test
node report.mjs
```

Set `CHROMIUM_PATH` to an already installed Chromium when desired. `BLOCKS=1` makes a smoke run; the default is 4. Each run writes `results/dashboard.json`. The two builds live under `dist/solid` and `dist/react`; the test HTTP server binds to loopback and closes automatically. Do not mix other benchmarks with the measured run.

## Implementations and tradeoffs

Both use the same 240 records, formulas, localization, two layouts, CSS design parameters, stable IDs and exact interaction sequence. All entries stay mounted: this is **not a virtual-scroll benchmark**. Analytics shows volume by region and the full ledger. Operations replaces that chart with a three-stage queue and the 180 active accounts. Skins alter color, padding, radii and typography without changing component sources.

* React: five unmodified shadcn/ui New York registry files (Button, Card, Dialog, Input, Table), with real Radix, CVA, Tailwind and cn. Upstream: [shadcn-ui/ui at b37b8de](https://github.com/shadcn-ui/ui/tree/b37b8de86abf8da35698ac8a0249118959330ed6/apps/v4/registry/new-york-v4/ui). Aliases implement the registry's import paths. MIT notice accompanies the source. Components are copied source, not a fictional shadcn runtime. Rows use `React.memo` with stable callbacks and preserve references for unchanged objects.
* Solid: the repository's actual TSX exports, styled through slots, wrapper classes, tokens and documented normal DOM. `Each` uses stable record ids and row getters even across immutable changes; the caller preserves unchanged object references in both apps. The same 40 out of 240 values change per tick. The Solid implementation is not assumed to be the optimum for every update model: a stable Solid store with per-cell signals could have a different cost and was not tested here.
* The new `TextField` forwards native input props and ref, while managing a stable label, optional hint and validation error. Assistive technology gets the active error and any caller-supplied description references, without manually concatenating ids or broadcasting every keystroke. Existing `Field` is unchanged and remains the better choice for custom controls.

## Scope of verification

Cold means a fresh browser context **within** a running Chromium process (not a fresh OS, network or browser); warm revisits reuse its HTTP asset cache. Alternate React-first and Solid-first order by block. The start marker waits for table DOM then two animation frames, not actual GPU presentation. 32 updates are replayed at animation-frame boundaries; renderer main-thread task, script, layout and style are CDP cumulative time deltas, not whole-device CPU percentages. p95 is computed per replay; the report shows medians across blocks. Raw samples are included; do not infer significance from small differences on a shared machine.

Outside timed ticks, every visit verifies the same row count/values, preservation of a focused row, descending order, live validation descriptions, operations filters, empty results, keyboard modal and focus restoration, changed computed radii and absence of page errors/initial horizontal overflow. Pixel 7 is viewport and touch emulation with host CPU, **not** hardware Android, iOS, assistive-technology certification or a full audit. No SSR/hydration, chart engine, infinite scrolling or backend was benchmarked.

## What this establishes (and what it does not)

The kit can compose these analytics and operations pages with both skins. This is not parity with the entire [shadcn catalog](https://ui.shadcn.com/docs/components) or [Kobalte](https://kobalte.dev/docs/core/overview/introduction). The applications intentionally do not emulate an entire UI system. Suggested next steps, prioritized by user tasks:

1. Keyboard and screen-reader tested combobox/command palette (IME, async results, empty/loading and focus handling). Evaluate a maintained headless primitive rather than writing another keyboard controller.
2. Accessible menus, tabs and multi-select, including touch and RTL; compound parts or explicit slot APIs where CSS variables alone do not reach all internals.
3. Editable forms with field groups, disabled/invalid states, native and custom selects, and error-summary focus; add published CSS customization contracts and consumer tests across multiple bundlers.
4. Production release gates: multi-browser and actual device tests, SSR hydration, high zoom/reduced motion, manual assistive-tech checks, package install and release automation. Competitor performance would require matched additional arms, not extrapolation from React.

See [measured results](RESULTS.md).