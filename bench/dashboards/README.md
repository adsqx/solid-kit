# Dashboard parity lab

Two views, two skins, six independent production builds including the ranking reference. Use a 240-account synthetic ledger with region analytics and an operations queue of 180 active accounts. Search, input validation, sort, detail dialog and live updates run locally, without credentials or network data.

## Reproduce

```sh
cd bench/dashboards
npm ci
npm run build
npx playwright install chromium
npm test
node report.mjs
npm run test:graph
npm run rank
npm run rank:browser
```

Open an independent Vite server with `npm run dev:solid`, `dev:solidui`, `dev:svelte` or `dev:react`. `CHROMIUM_PATH` can select an existing executable. `BLOCKS=1` runs a smoke test; default is ten rotated blocks (five permutations and their reverse). `ARMS=baseline,solid`, `PROFILES=phone` or `RESULT=/tmp/file.json` restrict/protect prior results. Tests serve only the local production files. Do not run other workloads alongside the timing. Original PR4 observations remain in `results/dashboard.json`; report that file explicitly.

## Arms

- **Solid baseline:** original immutable update model and legacy shared-map Each accessor, including its original per-row render syntax. Uses the same current component theme/markup as the tuned arm to isolate the row model; this is not a byte-for-byte reconstruction of the old CSS or the historical timing environment.
- **Solid Kit tuned:** Solid 1.9.21, stable record identity, native store signals per value, batch of the same 40 patches and a `RankedTable` with projected keys. The `solid-for` reference keeps the 0.2 native `For` strategy and the previous comparator. When sorting by ID, no value gets read in the list derivation. Selected details and regional totals still react when values change.
- **React + shadcn:** React 19.3.1, official shadcn New York recipe files unchanged ([upstream b37b8de](https://github.com/shadcn-ui/ui/tree/b37b8de86abf8da35698ac8a0249118959330ed6/apps/v4/registry/new-york-v4/ui)), native app state, memoized keyed rows and stable callbacks, Radix 1.9.1 + Tailwind 4. The registry sources are copied, not a fictional shadcn runtime.
- **Svelte:** Svelte 5.63.0, idiomatic `$state` deep value patches, `$derived` membership and totals, keyed `each` and native dialog. It is a Svelte reference app, not shadcn-svelte or a CSS port of Kit.
- **SolidUI:** Solid 1.9.21, identical `createLedger` to tuned Kit, official button/card/dialog/table/text-field Solid 1 recipes, unmodified except artifact line ending, from [the pinned official legacy registry](https://github.com/stefan-karger/solid-ui/tree/5294225363635afdd4663c1e376263997421e6d8/apps/docs/public/registry/ui). Uses the registry served for [`solidui-cli@0.7.2`](https://www.solid-ui.com/docs/migration), Kobalte 0.13.11 and Tailwind 3.4.17; this does not benchmark the current Solid 2 + UI SDK edition. Minified app utilities provide the import aliases and skin tokens, not replacements for the recipes.

`npm ci` resolves the same lockfile and doesn't extend the Kit's own runtime dependencies. CSS skins (key color, spacing, radius, typography) and workload match, not DOM semantics or every visual detail. Native dialogs and Kobalte/Radix use distinct trees, focus helpers, motion and overlays; raw size and rendering numbers express the particular compositions and include these implementation differences.

## Timing, evidence and limits

Cold means fresh browser context **within** the same running Chromium process. Warm revisits reuse its app asset cache. Start marker means rendered-table DOM + two animation frames, not GPU-presented first pixel. Each replay with the table mounted applies exactly 32 ticks of the same 40 value changes per tick. Main-task time includes scripting/laying out/styling/painting in Chromium's renderer; it is not CPU percentage, worker/compositor utilization, or whole-device wall time. Report per-replay p95 frame interval medians across blocks. Heap delta includes nondeterministic GC; treat as raw diagnostic, not overall memory use or a reliable ranking. Asset sizes are gzip output, without external logos or fonts.

Every scored replay verifies fixture and sort, descriptions, filtering, empty result, modal+Escape+restored focus, keeping row focus through changes, and working skins. Browser viewport/touch emulation is **not** physical Android, iOS, screen reader or whole-browser compatibility. No SSR/hydration, CSS engine isolation, whole bundle ecosystem, chart engine/virtual scroll/backend was measured.

Graph diagnostics run separately; `FIXED_TABLE=1` tries common fixed column geometry in every arm; `DISABLE_SCROLL_MASK=1` disables the fading Kit table mask in both Solid arms for diagnosis. These controls are explicit benchmark modes, not automatic production changes. An app with a known column layout can proactively set `parts.table.style` without forking Kit. The lab tests fast live tables but does not guarantee better performance for arbitrary user interfaces.

For public components, see [the library's native props and part hooks](../../CUSTOMIZATION.md). For numbers, see [measured results](RESULTS.md).

[Follow-up: matched-width table layout and separate paint/compositor traces](LAYOUT.md) tests fixed table geometry without switching the default.

[Follow-up: rank-changing updates and focus](RANK.md) drills into keyboard behavior when prices actually change the order.
