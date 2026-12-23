# Live rank-changing replay

This is a deliberately different workload from the original **ID-ordered** benchmark. Do not combine its timings with the earlier results.

## RankedTable with projected sort keys

**1,280 row moves, down from 1,968.** All 240 rows stay mounted. Each update changes 40 values and shifts 202 positions. An independent longest-common-subsequence check puts the lower bound at 40 moves per tick. The browser test requires that exact count across 32 ticks. Each test also checks every ID and value on every tick, element identity, Enter and Escape on the details dialog and focus in the search input.

| Production build | Row moves | Native blur events | Focus missing after commit |
|---|---:|---:|---:|
| Kit · RankedTable | 1,280 | 0 | 0 |
| Svelte | 1,296 | 16 | 0 |
| Kit · 0.2 For strategy | 1,968 | 32 | 0 |
| SolidUI | 1,968 | 32 | 0 |
| React · shadcn | 3,232 | 16 | 0 |

Counts are for one run with key 85 focused, identical on both profiles. The old focus check alone missed transient blur. `RankedTable` uses `moveBefore` for the focused row on supporting browsers. Other moves use `insertBefore`. On older browsers it attempts to restore focus without scrolling. Restoring focus cannot undo a native blur event. Use a single stable `tr` per key and a single `tr` for the optional fallback.

### Cost of 32 updates

[First 100 warm visits and 10 diagnostics](results/rank-projection.json) on Linux, AMD EPYC 9V74, Chromium 158.0.8127.0. Ten blocks per profile, rotating five builds and reversing the sequence in the second half. Phone uses Chromium device emulation on the same host. The server was shared and some visits had long stalls. All results, including the slowest, are retained. The `solid-for` build preserves the 0.2 placement and comparison logic in the current harness. Historical runs from other machines follow separately.

| Build | Desktop task ms | Phone task ms | Desktop CPU ms | Phone CPU ms | Desktop / phone p95 frame ms |
|---|---:|---:|---:|---:|---:|
| Kit · RankedTable | 327.0 | 462.5 | 323.7 | 462.7 | 16.7 / 20.5 |
| Kit · 0.2 For strategy | 537.6 | 637.9 | 524.0 | 632.8 | 20.5 / 33.4 |
| Svelte | 404.6 | 542.7 | 398.5 | 530.2 | 16.8 / 25.0 |
| SolidUI | 451.8 | 501.8 | 446.1 | 499.8 | 16.7 / 24.2 |
| React · shadcn | 657.9 | 823.6 | 649.7 | 800.1 | 37.1 / 50.0 |

Task is Chromium CDP `TaskDuration`. CPU is renderer `ThreadTime`. Both are deltas per replay, reported as medians. Frame columns show the median of per-replay p95s. The task median dropped 39% on desktop and 27% in emulation against the 0.2 strategy. Paired by block, Kit beat that reference 8/10 and 6/10 times, and Svelte 7/10 and 4/10 times. On the phone profile Kit ranged from 368 to 1,545 ms against 342 to 856 ms for Svelte. The median paired difference actually favored Svelte by 30.5 ms there. A universal ranking would overstate this evidence.

### Repeat on the same host

[Second 100 warm visits and 10 diagnostics](results/rank-repeat.json), with the same production benchmark, browser and rotation. No samples were dropped. The gap in row moves and native blur was identical. All implementations again preserved focus after every commit.

| Build | Desktop task ms | Phone task ms | Desktop CPU ms | Phone CPU ms | Desktop / phone p95 frame ms |
|---|---:|---:|---:|---:|---:|
| Kit · RankedTable | 458.9 | 502.8 | 446.4 | 503.2 | 16.8 / 24.2 |
| Kit · 0.2 For strategy | 698.0 | 594.0 | 667.3 | 586.9 | 33.4 / 28.8 |
| Svelte | 530.0 | 484.5 | 518.7 | 471.7 | 28.8 / 28.7 |
| SolidUI | 566.8 | 600.0 | 552.0 | 564.2 | 33.3 / 33.3 |
| React · shadcn | 831.3 | 648.9 | 816.7 | 638.5 | 50.0 / 33.4 |

Kit again beat the previous placement strategy in both profiles (7/10 paired wins each). Svelte had the lower median task time in phone emulation on this repeat. Its layout and style medians there were 117.1 and 26.9 ms versus 141.0 and 35.3 ms for Kit. Kit spent less time in script (67.3 versus 112.4 ms). Across both runs Kit won 13 of 20 desktop and 9 of 20 phone pairs against Svelte. At 60 Hz the repeat's 24.2 ms phone p95 is still over the 16.7 ms frame budget. Layout is the largest remaining measured stage.

### When to use moveBefore

Keep the state-preserving move for a retained row containing focus. In a separate [36-visit trial with six diagnostic checks](results/rank-atomic.json), applying it to **every** relocated survivor had a higher median task cost on both profiles. All three builds passed every order and focus check. Phone layout rose from 110.4 to 195.7 ms and style recalculation from 33.8 to 50.8 ms. The absolute times varied on the shared machine. These samples do not establish which browser primitive is faster in general.

| Policy | Desktop task ms | Phone task ms | Desktop / phone p95 frame ms | Moves / blur |
|---|---:|---:|---:|---:|
| Current Kit, focused row only | 379.9 | 454.2 | 16.8 / 20.5 | 1,280 / 0 |
| Experimental Kit, all survivors | 431.2 | 659.5 | 28.8 / 75.0 | 1,280 / 0 |
| Svelte | 375.6 | 453.9 | 16.8 / 25.0 | 1,296 / 16 |

Reproduce on a disposable checkout of `2b0090a` with its original lockfiles. Build the dashboard lab, then copy `dist/solid` to `dist/solid-previous` inside this directory. In `src/order.ts` at the package root, remove the `&& node.contains(active)` condition and replace `active = doc.activeElement` with `active = parent.moveBefore ? null : doc.activeElement`. Keep new row insertion unchanged. The raw trace uses `solid-previous` for the shipping policy and `solid` for the experiment.

```sh
npx vite build --config vite.solid.mjs
ARMS=solid-previous,solid,svelte BLOCKS=6 REQUIRE_FOCUS=1 FOCUS_IDS=85 RESULT=results/rank-local.json node profile-ranks.mjs
node report-ranks.mjs results/rank-local.json
```

### What changes the cost

1. Preserve the longest ordered subsequence of existing rows. Skip common prefixes and suffixes, fast-path a pure insert or delete, then place the remaining rows from right to left. Unit checks cover all 5,040 permutations of seven records and 750 generated mixed edits.
2. Cache filter membership separately. Sample a tracked sort key once per record with `sortRows`. This stable sort leaves missing values last. The Solid, Angular and React Kit data tables use the same helper. The ranked dashboard also opts into `RankedTable`. While sorted by ID, 40 changed values cause 40 text mutations and no list recomputation.
3. Skip the container-query scope on a flat ranked table, keeping responsive stacked tables unchanged. In the Solid comparison, row heights and table widths match on both profiles. Scripting fell from 112.4 to 58.1 ms on desktop and from 116.1 to 62.0 ms in phone emulation. Layout still dominates at 104.3 and 122.0 ms.

[Earlier run before projecting keys](results/rank-lis.json) illustrates the limits of counting DOM moves alone. The already minimal placement path used 442.9 ms versus 411.7 ms for For on desktop and 518.2 versus 573.4 ms in emulation. These are separate runs with host variance. The final change combines multiple optimizations.

### Reproduce the current experiment

```sh
npm ci
npm --prefix bench/dashboards ci
npx playwright install chromium
npm run bench:rank
npm run bench:browser
```

The last command starts the interactive dashboard. Choose an implementation and run it to check visible order, moves, focus, blur and frame intervals. Use the CLI for renderer timing, detailed checks and paired comparisons. Set `CHROMIUM_PATH` to use an installed Chromium. From this directory `node report-ranks.mjs results/rank-projection.json` prints medians, ranges and paired differences without launching the browser.

## Historical measurements

The next section records 0.2 on its original machine. The subsequent PR #5 experiments targeted 0.1 and motivated the 0.2 table fix.

## Version 0.2 of the kit

[50 warm visits and 10 focus checks](results/rank-replay-v2.json), five rotated blocks per profile, Chromium 159, a Linux server with 4 cores, nothing else running. `solid-0.1` is the same dashboard with the
library at `7b19fa6`. This is another machine than below: compare the arms with each other, not with the older tables.

```text
profile | arm | p95 frame ms | main-task ms | script ms | layout ms | recalc style ms
desktop | solid-0.1 | 33.3 | 495.4 | 126.7 | 146.0 | 65.0
desktop | solid | 16.7 | 313.1 | 67.6 | 92.1 | 33.8
desktop | react | 16.7 | 421.0 | 81.9 | 121.6 | 71.3
desktop | svelte | 16.7 | 249.3 | 73.7 | 64.8 | 17.5
desktop | solidui | 16.7 | 323.9 | 74.1 | 87.9 | 45.9
phone | solid-0.1 | 16.7 | 473.3 | 98.3 | 116.0 | 45.7
phone | solid | 16.7 | 421.9 | 78.2 | 104.9 | 40.1
phone | react | 24.2 | 512.6 | 93.9 | 135.5 | 78.9
phone | svelte | 16.7 | 340.1 | 86.4 | 76.0 | 20.5
phone | solidui | 16.7 | 441.5 | 82.7 | 103.9 | 54.0
```

- Against 0.1 the kit needs 37 % less main-thread time on the desktop and 11 % less on the phone.
- **Svelte needs the least here**, on both screens: it moves a third fewer rows (1,296 against 1,968) and spends half the time on styles. The kit is second.
- No arm lost the focus after any of the 32 changes of order.

## How it is measured

1. Load and warm an independent production build, switch to descending Units order, and focus the same key before replay. The 240-account fixture holds 40 changing values. Each tick adds or subtracts 173 from those values, alternating to create upward and downward crossings. Exactly 202 out of 240 positions change on each of 32 ticks. No other fields or records change, and the same input is fed to legacy Solid, tuned Solid Kit, React/shadcn, Svelte, and legacy official SolidUI with shared Solid state.
2. Untimed checks compare all 240 IDs **and values at every tick**, confirm the focused row button is the original element, and assert focus by ID after each commit. When testing the fixed app, they verify pressing Enter still opens the details for that same ID, Escape restores that focus, and focusing the regular search input is respected on the next rank update. The timed stage uses the same workload without per-tick DOM inspection, and still checks the final state and focus.
3. Per-replay p95 is reported as the median over warm visits. Five rotated blocks per profile. Renderer task, scripting, layout, and style are CDP cumulative time deltas; there is no SSR, external data, virtual list, or physical phone in this fixture.

## The focus bug and boundary

Moving a keyed DOM node can drop keyboard focus even though its element and record survive. Four near-top row IDs, all five implementations, 32 ticks each on Pixel 7 emulation, reproduced this behavior:

| Dashboard | After-commit losses before | Losses after |
|---|---:|---:|
| Legacy Solid | 128 / 128 | 0 / 128 |
| Solid Kit | 128 / 128 | 0 / 128 |
| React/shadcn | 0 / 128 | 0 / 128 |
| Svelte | 80 / 128 | 0 / 128 |
| SolidUI | 128 / 128 | 0 / 128 |

[Before](results/rank-focus-before.json) · [After](results/rank-focus-after-phone.json) · [Timed runs and companion diagnostics](results/rank-replay.json)

The fix is shared by the demo dashboards, which list their rows with Solid’s `For`. Since 0.2 the kit’s own `Each` does the same for its lists; `For` does not. It restores the original connected control with `preventScroll` only if a sorted live update left focus on `body`. It never overrides focus on another control or restores a removed element. This does not suppress native blur events or manage off-screen focus in a virtualized grid. The instrumented numeric accessor counts from the ID-ordered replay are not a count of **all** reads or derived work.

## Original replay commands

```sh
cd bench/dashboards
npm ci
npm run build
npx playwright install chromium
CHROMIUM_PATH=/path/to/chromium BLOCKS=5 REQUIRE_FOCUS=1 FOCUS_IDS=85 RESULT=results/rank-local.json node profile-ranks.mjs
node report-ranks.mjs results/rank-local.json

# Repeat the focus-loss diagnosis; no timed CPU samples.
CHROMIUM_PATH=/path/to/chromium PROFILES=phone BLOCKS=0 FOCUS_POLICY=observe \
  RESULT=/tmp/rank-observe.json node profile-ranks.mjs
```

Open any local dashboard with `?replay=rank` to try the same deterministic change pattern; keep the list sorted by Units. Without that query parameter, each tick is the original +1. Executable path can be omitted for Playwright’s installed Chromium.

## Matched rank benchmark

50 warm visits passed. These are medians, not universal framework rankings. Renderer task time is the total over a 32-tick replay; p95 is the frame interval.

```text
profile | arm | p95 frame ms | main-task ms | script ms | layout ms | recalc style ms
desktop | baseline | 439.2 | 3426.2 | 686.4 | 732.6 | 296.4
desktop | solid | 439.1 | 3889.7 | 655.9 | 628.4 | 313.1
desktop | react | 83.3 | 1482.6 | 357.7 | 419.1 | 192.0
desktop | svelte | 74.2 | 1332.5 | 354.8 | 369.5 | 80.3
desktop | solidui | 65.0 | 1061.9 | 267.7 | 286.5 | 136.3
phone | baseline | 323.4 | 3916.5 | 666.7 | 1121.2 | 272.6
phone | solid | 199.9 | 2722.0 | 435.7 | 726.4 | 227.2
phone | react | 198.3 | 1956.4 | 505.4 | 433.5 | 252.5
phone | svelte | 100.0 | 1762.3 | 359.2 | 531.9 | 95.5
phone | solidui | 131.7 | 2103.9 | 429.1 | 477.4 | 236.9
profile | arm | tracked after-commit focus losses | native blur events | subtree TR insertions
desktop | baseline | 0/32 | 32 | 1968
desktop | solid | 0/32 | 32 | 1968
desktop | react | 0/32 | 16 | 3232
desktop | svelte | 0/32 | 16 | 1296
desktop | solidui | 0/32 | 32 | 1968
phone | baseline | 0/32 | 32 | 1968
phone | solid | 0/32 | 32 | 1968
phone | react | 0/32 | 16 | 3232
phone | svelte | 0/32 | 16 | 1296
phone | solidui | 0/32 | 32 | 1968
```

- Tuned Solid retained its phone benefit against legacy in this stress case: 323.4 → 199.9 ms p95 and 3916.5 → 2722.0 ms renderer tasks. It did **not** improve desktop p95: both were about 439 ms, and the tuned arm used more desktop renderer task time.
- SolidUI uses the exact same Solid ledger and focus helper as Kit, with 1,968 observed TR insertions in both. Nevertheless its desktop p95 was 65.0 ms vs 439.1 ms for Kit. React did more TR insertions than Kit and was faster on desktop. Do not equate DOM insertion count with browser cost or attribute all of this gap to reactive storage.
- The Svelte arm had the smoothest median phone result here (100.0 ms); SolidUI had the smoothest desktop result (65.0 ms). React had a similar phone p95 to Kit in this particular series but used less renderer task time.
- A TR insertion count is a count of nodes added by root-level tbody child-list mutations including reinsertions of existing rows, not new component mounts. Native blur was still observable with the guard active, but the selected focus was present after every inspected commit and could open the correct details with Enter.

## Why Kit lagged on this workload

We interleaved four additional desktop blocks of the same rank replay. In every arm the table and available scroller were exactly 866 px wide, with 53 px rows, so no horizontal fade was visually needed. The CSS-only controls don't replace rendering logic or change rows, focus, geometry or rank inputs.

```text
profile | arm | p95 frame ms | main-task ms | script ms | layout ms | recalc style ms
desktop | solid | 589.1 | 5431.3 | 949.1 | 1483.6 | 708.0
desktop | solid+no-mask | 103.8 | 1521.5 | 335.0 | 525.7 | 122.5
desktop | solid+no-container | 360.4 | 3737.9 | 699.6 | 1057.5 | 491.2
desktop | solidui | 108.4 | 1718.2 | 380.2 | 423.7 | 186.3
profile | arm | tracked after-commit focus losses | native blur events | subtree TR insertions
```

[Raw CSS-ablation observations](results/rank-css-ablation.json). Removing the mask and its scroll-linked animation cut renderer task time by 72% in this separate run. Removing the container-query context alone did not recover that gain. Chrome was still applying the old mask and scroll-animation treatment to a fitting table even though its resolved fade distance was zero. This implicates the **mask/animation treatment together**; it is not a measurement of GPU usage and does not assign a cost to each CSS property independently.

The fix gates the existing CSS fade by detected horizontal overflow using native `ResizeObserver` on the scroller and table. It doesn't add a scroll handler, hide or remove rows, change scroll geometry, or turn off the fade where horizontal scrolling exists. API and slot signatures remain unchanged. The production gate is not the always-off ablation.

## Exact source fix: before and after

[16 paired production-build observations](results/rank-table-fade.json), four interleaved blocks per profile, with the same focus helper and equal wrapper/table widths and row heights. The old build had a mask even though scroll width equaled client width; the new build had no mask on these fitting tables. The geometry and focus assertions remained unchanged.

```text
profile | arm | p95 frame ms | main-task ms | script ms | layout ms | recalc style ms
desktop | solid-before | 419.6 | 3748.9 | 750.4 | 1071.3 | 391.1
desktop | solid | 70.4 | 1201.9 | 314.3 | 349.6 | 99.6
phone | solid-before | 186.2 | 2048.8 | 420.1 | 445.2 | 177.9
phone | solid | 62.1 | 1291.8 | 216.4 | 317.6 | 99.7
profile | arm | tracked after-commit focus losses | native blur events | subtree TR insertions
desktop | solid-before | 0/32 | 32 | 1968
desktop | solid | 0/32 | 32 | 1968
phone | solid-before | 0/32 | 32 | 1968
phone | solid | 0/32 | 32 | 1968
```

All four pairs per profile improved both p95 frame interval and renderer task time. Desktop p95 was **419.6 → 70.4 ms** and main-thread tasks **3748.9 → 1201.9 ms**. Emulated phone p95 was **186.2 → 62.1 ms** and tasks **2048.8 → 1291.8 ms**. Native blur signals, stable focus and 1,968 TR insertions were unchanged in the paired diagnostics. These are within-fixture measurements; don't combine their medians with the earlier five-arm run to declare a universal winner.

Strict types and five production builds passed. Chromium desktop and phone-emulation tests verify that a fitting table has no mask, narrowing the space/expanding the table re-enables the existing fade, horizontal scrolling and keyboard focus still work, both native refs work, and fitting the content again removes the mask. All five ID-ordered apps passed their 20-visit smoke; after applying the mask fix, the exact new Kit build passed another four cold/warm ID-ordered visits. No startup or SSR performance gains are claimed.

To reproduce the paired source fix, make a disposable checkout of `61bbdfa` (the styles have been split into modules since). Build the dashboard with just `src/data.tsx` and `src/kit.css` taken from the base main commit `7b19fa6`; keep the current dashboard files and focus helper. Save the resulting `dist/solid` as `dist/solid-before`. Restore those two files to the follow-up revision and rebuild. Run `ARMS=solid-before,solid BLOCKS=4 REQUIRE_FOCUS=1 FOCUS_IDS=85 RESULT=results/rank-table-fade.json node profile-ranks.mjs`.
