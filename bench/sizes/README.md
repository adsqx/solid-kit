# Weight of one component, per library

Eight components, each as one small working app, built the same way for every library that has it.

    npm ci && npm run build:angular                       # at the root
    npm ci --prefix bench/sizes --legacy-peer-deps --ignore-scripts
    node bench/sizes/run.mjs --check --json               # tables, results.json; --check opens every app in Chromium

- esbuild, minified, production, gzip -9 of the script and of the style sheet, each on its own. kB is 1000 bytes.
- The framework stays outside on every side: `solid-js`, `react`, `react-dom`, `@angular/{core,common,forms,platform-browser}`, `rxjs`.
- A cell is `script + styles`. One number: the library ships no CSS (Kobalte, Ark UI, Radix, react-aria, TanStack Table), so what you
  see on the screen is not there yet, or its styles are inside the script (MUI).
- Kit styles: `tokens.css` and the sheets of the parts used. Material: the script carries the component styles; the second number is the
  `azure-blue` theme.
- A column is the closest thing that library has. Features differ: MUI X Data Grid and Date Pickers do far more than a table or a date
  field here, and the headless libraries leave more to you. `—`: no such part, or not measured. `cases/` has the code.
- One component alone pays for everything it shares with others. The last row is one app with all eight.

@angular/material 20.2.14, @ark-ui/solid 5.40.3, @kobalte/core 0.13.15, @mui/material 7.3.11, @mui/x-data-grid and x-date-pickers 8.29.7,
@tanstack/solid-table and react-table 8.21.3, radix-ui 1.9.1, react-aria-components 1.23.0, react-day-picker 9.14.0.
Solid 1.9.21, React 19.3.1, Angular 20.3.26. Measured 2026-12-25.

## Solid

| Component | Solid Kit | Kobalte | Ark UI | TanStack Table |
|---|---:|---:|---:|---:|
| button | 0.7 + 1.8 | 1.6 | — | — |
| card | 1.8 + 1.7 | — | — | — |
| dialog | 3.2 + 3.5 | 9.5 | — | — |
| select | 7.7 + 5.1 | 30.5 | — | — |
| combobox | 7.7 + 5.1 | 32.3 | — | — |
| tabs | 2.0 + 1.0 | 11.1 | — | — |
| table | 5.7 + 4.4 | — | — | 14.4 |
| datepicker | 8.0 + 4.6 | — | 45.3 | — |
| all eight in one app | 18.1 + 8.6 | — | — | — |

## React

| Component | React Kit | Radix | MUI | react-aria | day-picker + Radix | TanStack Table |
|---|---:|---:|---:|---:|---:|---:|
| button | 0.4 + 1.8 | — | 40.0 | 13.3 | — | — |
| card | 0.9 + 1.7 | — | 35.6 | — | — | — |
| dialog | 2.0 + 3.5 | 18.1 | 49.9 | 28.8 | — | — |
| select | 5.5 + 5.1 | 36.2 | 61.0 | 59.1 | — | — |
| combobox | 5.5 + 5.1 | — | 81.6 | 62.8 | — | — |
| tabs | 1.5 + 1.0 | 10.1 | 43.5 | 33.3 | — | — |
| table | 3.8 + 4.4 | — | 228.4 | 63.1 | — | 14.2 |
| datepicker | 5.8 + 4.6 | — | 133.4 | 77.8 | 48.9 | — |
| all eight in one app | 13.3 + 8.6 | — | 286.9 | — | — | — |

## Angular

| Component | Angular Kit | Material |
|---|---:|---:|
| button | 0.6 + 2.3 | 12.0 + 1.3 |
| card | 1.5 + 2.2 | 3.9 + 1.3 |
| dialog | 3.0 + 4.0 | 33.3 + 1.3 |
| select | 6.6 + 5.5 | 42.6 + 1.3 |
| combobox | 6.9 + 5.5 | 41.9 + 1.3 |
| tabs | 1.8 + 1.5 | 23.5 + 1.3 |
| table | 5.2 + 4.8 | 72.8 + 1.3 |
| datepicker | 7.1 + 5.0 | 65.6 + 1.3 |
| all eight in one app | 19.2 + 9.1 | 126.4 + 1.3 |
