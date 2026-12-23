# Dashboard results: five arms

[100 raw validated observations](results/dashboard-v2.json), 5 rotated blocks, Chromium 158.0.8127.0, Linux, 1440px desktop and Pixel 7 **emulation** using the same machine. Native automatic table geometry, CSS mask unchanged. These are medians, not claims of statistical significance or hardware-specific performance.

```text
profile | arm | cold/warm first rows (ms) | live CPU cold/warm (ms) | p95 frame warm (ms) | live JS warm (ms) | layout warm (ms) | DOM
desktop | baseline | 225.1/229.4 | 507.3/574.9 | 40.8 | 193.0 | 184.8 | 1279
desktop | solid | 170.9/149.6 | 563.9/481.1 | 31.7 | 81.9 | 162.7 | 1279
desktop | react | 180.0/247.8 | 450.3/599.6 | 40.9 | 163.4 | 212.2 | 1274
desktop | svelte | 211.8/358.6 | 861.8/370.5 | 16.8 | 106.4 | 151.5 | 1274
desktop | solidui | 312.4/242.3 | 475.4/501.0 | 24.2 | 88.1 | 175.5 | 1275
phone | baseline | 219.6/274.4 | 630.0/538.4 | 33.4 | 148.8 | 152.6 | 1279
phone | solid | 239.6/216.2 | 430.9/452.5 | 33.3 | 74.3 | 141.2 | 1279
phone | react | 254.2/151.2 | 659.9/527.7 | 24.2 | 132.5 | 212.7 | 1274
phone | svelte | 274.2/177.6 | 538.8/446.7 | 24.2 | 109.3 | 156.9 | 1274
phone | solidui | 443.2/280.3 | 699.8/556.6 | 33.3 | 103.4 | 220.7 | 1275
```

- Warm scripting fell by 58% desktop and 50% emulated phone versus the legacy Solid app. It was lower than React, Svelte and SolidUI in this warm script-time sample, but that is not total time or a universal ranking.
- Relative to the legacy Solid app, warm renderer tasks fell from 574.9 to 481.1 ms desktop and 538.4 to 452.5 ms on the emulated phone. React used 599.6/527.7; Svelte used 370.5/446.7; SolidUI used 501.0/556.6 ms. These are medians of separate scenarios, not a significance test.
- On the emulated phone tuned Solid p95 was 33.3 ms, versus 24.2 ms in both React and Svelte. On desktop cold update tasks React beat tuned Solid. Solid also did not win warm first rows on the phone. Lower script CPU alone doesn't imply smoother frames.
- All five arms render actual comparable dashboards and pass interactions. SolidUI shares the same ledger as tuned Kit; native/Kobalte/Radix controls and CSS output differ. Svelte uses native DOM here and is not shadcn-svelte.

## Independent dependency-graph probe

```text
baseline {"rowOrValueReads":984,"listRecomputations":0,"textMutations":40,"rowReplacements":0}
solid {"rowOrValueReads":40,"listRecomputations":0,"textMutations":40,"rowReplacements":0}
```

The baseline probe counts instrumented getter reads across both the groups and main table; tuned reads shown here are instrumented numeric-cell reads. This is not a count of all dashboard reads: the totals and other derived work are not included. Both made 40 text mutations and no row replacements. The old list path depends on the replacement array and rebuilds the key map; only the tuned list derivation exposes a recompute counter. The baseline zero in the uninstrumented counter does **not** mean its filtering/reordering path was skipped. The tuned list's membership neither recalculates nor rewrites rows on an unsorted live update. Browser layout still runs after text changes; we did not find synchronous layout reads in this update path. The remaining renderer work beyond logged script, layout and style is not independently attributed to painting.

## CSS ablation

[8 additional phone-only observations](results/dashboard-table-mask-off.json), two alternating blocks, `DISABLE_SCROLL_MASK=1`. Its sample is smaller and sequential to the main series; it's diagnostic, not a matched randomized comparison to the primary run.

```text
profile | arm | cold/warm first rows (ms) | live CPU cold/warm (ms) | p95 frame warm (ms) | live JS warm (ms) | layout warm (ms) | DOM
phone | baseline | 230.4/483.5 | 572.2/551.3 | 33.4 | 185.8 | 140.6 | 1280
phone | solid | 300.7/176.0 | 559.1/670.0 | 33.3 | 104.6 | 235.3 | 1280
```

Disabling the existing decor mask didn't materially improve p95 for tuned Solid in this short run. Keep it unchanged. The separate [matched-width follow-up](LAYOUT.md) evaluates fixed layouts and compositor behavior.

## Measured output payloads

```text
../dist/solid/index.html                  0.40 kB │ gzip:  0.28 kB
../dist/solid/assets/index-CEc0JwMn.css  28.56 kB │ gzip:  6.79 kB
../dist/solid/assets/index-C_zuKaTu.js   34.54 kB │ gzip: 12.88 kB
../dist/baseline/index.html                  0.40 kB │ gzip:  0.28 kB
../dist/baseline/assets/index-CEc0JwMn.css  28.56 kB │ gzip:  6.79 kB
../dist/baseline/assets/index-t7sCo339.js   30.37 kB │ gzip: 11.47 kB
../dist/react/index.html                   0.40 kB │ gzip:  0.29 kB
../dist/react/assets/index-Cr90V4zg.css   22.11 kB │ gzip:  5.37 kB
../dist/react/assets/index-DpBwN_XB.js   316.05 kB │ gzip: 99.76 kB
../dist/svelte/index.html                  0.40 kB │ gzip:  0.28 kB
../dist/svelte/assets/index-BwFwOaXi.css   3.06 kB │ gzip:  1.17 kB
../dist/svelte/assets/index-CPxZ7vym.js   46.61 kB │ gzip: 18.26 kB
../dist/solidui/index.html                  0.40 kB │ gzip:  0.28 kB
../dist/solidui/assets/index-DUnEEjl8.css  16.07 kB │ gzip:  4.36 kB
../dist/solidui/assets/index-D7TstTO2.js   87.03 kB │ gzip: 30.04 kB
```

These are complete standalone builds at the start of the illustrated suite, not a normalized per-library runtime size. Builds share data/layout goals but not every DOM wrapper or feature. The package's other widgets are tree-shaken and not all part of this fixture. A later slot wiring check in the shared field avoided repeated slot construction; no live table, CSS or timing harness logic changed after build capture.

The [historical PR4 benchmark](https://github.com/adsqx/solid-kit/blob/b09767cafda96ab2f744230cd54f8661e576d565/bench/dashboards/RESULTS.md) and its raw results are preserved separately. Treat synthetic fixtures as reproducible inputs, not evidence about live customers or financial data.

## Version 0.2 of the kit

[200 raw validated observations](results/dashboard-v3.json), 10 rotated blocks, Chromium 159, a Linux server with 4 cores, nothing else running. `main` is the tuned Solid dashboard with version 0.1 of the kit,
`solid` the same dashboard with 0.2. This is another machine than above: compare the arms with each other, not with the first table.

```text
profile | arm | cold/warm first rows (ms) | live CPU cold/warm (ms) | p95 frame warm (ms) | live JS warm (ms) | layout warm (ms) | DOM
desktop | main | 89.9/54.6 | 140.4/125.3 | 16.7 | 26.6 | 47.2 | 1279
desktop | solid | 72.6/52.9 | 128.5/132.0 | 16.7 | 23.9 | 49.0 | 1279
desktop | react | 111.4/75.2 | 164.0/166.4 | 16.7 | 48.5 | 49.5 | 1274
desktop | svelte | 66.1/51.8 | 152.9/140.4 | 16.7 | 43.1 | 47.0 | 1274
desktop | solidui | 113.1/72.8 | 157.9/151.4 | 16.7 | 31.5 | 53.0 | 1275
phone | main | 103.7/59.2 | 176.8/170.4 | 16.7 | 28.7 | 50.7 | 1279
phone | solid | 97.8/60.5 | 171.7/169.3 | 16.7 | 24.6 | 51.1 | 1279
phone | react | 125.8/90.1 | 204.5/206.9 | 16.7 | 50.7 | 52.6 | 1274
phone | svelte | 71.8/62.1 | 188.5/183.7 | 16.7 | 47.9 | 51.6 | 1274
phone | solidui | 126.9/99.2 | 207.5/193.3 | 16.7 | 33.3 | 57.5 | 1275
```

- Next to React, Svelte and SolidUI the kit's dashboard uses the least processor time while values change, on both screens. Svelte shows its first rows sooner on a cold visit.
- Between 0.1 and 0.2 a live table is even: 10 to 14 % less script, the same layout, and the total moves both ways within the noise. The rows of this table are plain cells, so the
  gains of the blocks themselves show in [the element bench](../elements/RESULTS.md), not here.
- Payload of the page, gzip: kit 14.7 kB of script and 5.8 kB of styles (0.1: 12.9 and 6.8), React 99.8 and 5.4, Svelte 18.3 and 1.2, SolidUI 30.0 and 4.4.
