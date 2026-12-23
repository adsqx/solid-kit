# Follow-up: table layout and compositor

**Decision: keep the current automatic table layout.** An opt-in CSS fixed layout helped the desktop fixture, but did not show a matching phone improvement. There is no stylesheet or component API change from this investigation.

## Method

The five-arm study is a separate workload report. This follow-up holds the dashboard code and warmed asset cache constant and compares a four-way crossover: Solid Kit and Svelte (each with native automatic or fixed table layout). For each fixed case the harness samples its own pre-replay automatic column widths, sets those widths; all rendered column widths remain within 2 CSS pixels. This measurement is for the benchmark setup only. Do not query cell geometry repeatedly during app updates to imitate it.

Eight balanced blocks on desktop and on emulated Pixel 7 in Chromium 158, 64 validated warm samples. Each sample updates the same 40 out of 240 values across 32 frames. It verifies all rows and metrics, page width, preserved focus, keyboard dialog open and Escape. CSS and accessibility trees differ between frameworks as in the main lab. These are medians, not a significance test or results on a physical device.

```sh
cd bench/dashboards
npm ci
npm run build
npx playwright install chromium
CHROMIUM_PATH=/path/to/chromium node profile-layout.mjs  # executable override optional
node report-layout.mjs
```

[Raw observations and compact trace summaries](results/table-layout-profile.json). `BLOCKS`, `PROFILES`, `TRACE_BLOCKS`, `PAINT_ABLATION` and `RESULT` override defaults. `p95` is computed per replay (median over blocks). A paired result is the median of within-block fixed-minus-auto differences, not the difference of the two marginal medians. Negative is lower; rounded ties can have mixed individual orderings.

## Untraced timing

```text
profile | arm | p95 frame ms | main task ms | script ms | layout ms | recalc style ms | layouts
desktop | solid-auto | 57.5 | 671.4 | 161.6 | 269.9 | 13.4 | 32.0
desktop | solid-fixed | 33.3 | 493.6 | 101.8 | 199.2 | 7.2 | 32.0
desktop | svelte-auto | 41.7 | 601.1 | 161.4 | 239.6 | 6.0 | 32.0
desktop | svelte-fixed | 33.3 | 494.6 | 129.0 | 183.9 | 7.3 | 32.0
paired desktop solid -28.0 (6/8 wins) | -143.7 (6/8 wins) | -48.1 (7/8 wins) | -35.8 (5/8 wins) | -6.4 (6/8 wins) | 0.0 (0/8 wins)
paired desktop svelte -8.4 (6/8 wins) | -127.2 (6/8 wins) | -34.9 (6/8 wins) | -39.3 (4/8 wins) | -0.6 (4/8 wins) | 0.0 (0/8 wins)
phone | solid-auto | 33.4 | 524.1 | 108.2 | 176.6 | 9.3 | 32.0
phone | solid-fixed | 33.4 | 539.9 | 105.3 | 164.6 | 6.4 | 32.0
phone | svelte-auto | 37.0 | 509.0 | 119.1 | 190.2 | 7.7 | 32.0
phone | svelte-fixed | 33.4 | 615.9 | 149.1 | 184.5 | 9.3 | 32.0
paired phone solid -8.3 (5/8 wins) | -31.3 (4/8 wins) | 0.5 (4/8 wins) | -19.4 (6/8 wins) | -3.2 (6/8 wins) | 0.0 (0/8 wins)
paired phone svelte 0.1 (3/8 wins) | 125.8 (3/8 wins) | 23.8 (3/8 wins) | 10.8 (4/8 wins) | 1.1 (3/8 wins) | 0.0 (0/8 wins)
```

- In Solid on desktop, fixed columns reduced median p95 from 57.5 to 33.3 ms and renderer tasks from 671.4 to 493.6 ms, both better in 6 of 8 paired blocks. Svelte’s desktop fixed arm also improved, which argues against attributing the result solely to Solid.
- On the emulated phone the median p95 for Solid was 33.4 ms with either layout. Fixed reduced layout time (176.6 → 164.6 ms) in 6 of 8 pairs, but was only 4 of 8 for renderer task time (marginal medians 524.1 vs 539.9 ms), so it did not clear the no-regression gate. Svelte’s fixed arm also did not show a reliable phone task reduction.
- Every arm still completed 32 layouts. Removing automatic width discovery can change the amount of work; it did not remove the need to lay out the native table after these changes. We did not discover a synchronous DOM geometry read in the timed handler. One early phone pilot with nonmatched column proportions looked more favorable; those numbers were not used for this decision.

## Separate Chromium trace (no trace mixed into the timing above)

```text
trace | block | arm | marker ms | Layout | UpdateLayoutTree | PrePaint | Paint | Layerize | raster slices | raster total duration
phone | 1 | solid-auto | 571.6 | 125.6 | 5.2 | 27.3 | 229.7 | 11.7 | 0 | 0.0
phone | 1 | solid-fixed | 796.4 | 187.5 | 11.3 | 54.4 | 568.2 | 16.2 | 0 | 0.0
phone | 1 | svelte-fixed | 1241.0 | 335.5 | 9.6 | 43.6 | 637.5 | 20.1 | 0 | 0.0
phone | 1 | svelte-auto | 636.2 | 160.7 | 9.2 | 40.1 | 432.3 | 9.0 | 0 | 0.0
phone | 2 | svelte-auto | 1034.0 | 234.5 | 5.9 | 52.0 | 779.7 | 16.3 | 0 | 0.0
phone | 2 | svelte-fixed | 1086.4 | 188.3 | 10.1 | 48.5 | 835.1 | 14.8 | 0 | 0.0
phone | 2 | solid-fixed | 2029.0 | 388.8 | 15.4 | 61.0 | 1639.0 | 39.2 | 0 | 0.0
phone | 2 | solid-auto | 1726.0 | 336.2 | 28.6 | 196.8 | 1216.3 | 18.0 | 0 | 0.0
phone | 1 | svelte-auto (paint ablation) | 881.1 | 188.3 | 12.2 | 69.9 | 588.6 | 12.7 | 0 | 0.0
phone | 1 | solid-auto (paint ablation) | 1172.0 | 207.7 | 9.4 | 41.8 | 454.9 | 6.6 | 0 | 0.0
```

The table-only paint ablation sets temporary opacity to zero after moving focus, leaves layout intact and removes the diagnostic style before functional assertions. It is not a proposed change. In both apps, named compositor DrawFrame events fell to 1–2 (usual 31–32) but layer-activation events remained 31. This confirms the control changed visual output without removing the table layout. It does **not** make DOM/render work disappear.

Trace wall-slice sums are category diagnostics, not additive CPU milliseconds; nested work can overlap. Layout, style, prepaint and paint slices varied significantly across the two trace blocks. No matching raster-task event was captured in the selected compositor/raster threads; this is **missing coverage**, not zero raster cost. We cannot assign the earlier p95 gap to the GPU or to one framework’s paint implementation using these traces.

Use `parts.table.style` to opt into CSS fixed layout on a **known-width desktop table** if a comparable app trace justifies it; declare its columns and check wrapping/focus. Don’t apply it to every Kit table. The next useful test is paired real-device runs with frame/compositor deadlines and raster timing, matching row heights and using a more stable machine. No new headless or wrapper API is needed purely to run this experiment.
