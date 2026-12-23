# Dashboard comparison, 23 December 2026

Real production apps, Chromium 158.0.8127.0 / Linux, Node 24.24.0, four alternating blocks, 32 visits. All functional checks passed on desktop and a touch-emulated Pixel 7. These are sample medians, not confidence intervals. [Raw observations](results/dashboard.json) and [protocol](README.md).

| Profile | App | First rows: cold / warm ms | Live renderer main tasks: cold / warm ms¹ | Warm p95 frame interval ms | Initial DOM elements |
|---|---|---:|---:|---:|---:|
| Desktop | React + shadcn | 338.5 / 200.9 | 575.9 / 619.4 | 41.7 | 1,274 |
| Desktop | Solid Kit | 282.4 / 196.2 | 927.3 / 605.1 | 40.9 | 1,279 |
| Touch emulation | React + shadcn | 307.0 / 286.0 | 676.0 / 611.8 | 28.8 | 1,274 |
| Touch emulation | Solid Kit | 185.3 / 276.9 | 582.0 / 666.2 | 41.7 | 1,279 |

¹ Task-duration deltas across the 32 frame-paced updates, not CPU utilization or time to handle a single click. An update mutates 40 records. For this application the medians favored Solid on startup, but the warm differences of ~5–9 ms do **not** establish a reliable advantage. Warm emulated-phone live updates favored React. For both, the interval can exceed the 16.7 ms budget. On desktop cold live tasks also favored React. An earlier pre-format sample favored React for desktop cold startup: order, machine load and GC matter. Do not mix or pool the preliminary and final data.

**What ships:** final static HTML ~0.40 kB each, minified JS / CSS gzip 11.22 / 6.71 kB Solid vs 99.76 / 5.37 kB React. Includes the selected entire app and runtime. Solid uses native HTML dialog, focus rules, tokens and classes; React uses Radix dialog/focus infrastructure, React DOM, registry utilities, lucide close icon and Tailwind. Both implement the tested interactions. Not all Radix composition, portal or animation options have a 1:1 Solid API. The table measures the actual alternatives, not instruction-by-instruction framework overhead. No JS heap or energy winner claimed.

**Release scope:** no app deployment, no breaking change to existing widgets, no new runtime dependency of Solid Kit. The public shape is a small additive TextField; all React dependencies stay isolated in this lab. The separate `CHROMIUM_PATH=/path/to/chromium node asset-check.mjs` check decoded BNB/DOGE SVGs from a nested application path with the documented Coin path override. Neither chart workloads, real phones nor any third Solid library were timed.

Production JS SHA-256: Solid `720d8fb0c39ba1e66280906b35e4e429acd0a49d7e5ea3d9610758191014b0ed`; React `556a2b1f88376e4069fa9c7f17e38b1c6b35d6a78ba63ea55d8978500df8f7dc`.
