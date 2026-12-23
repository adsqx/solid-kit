# Elements, one by one

Small programs that each do one thing. They pass NDJSON (one JSON object per line) through pipes; progress goes to stderr.
Every element is measured alone, in up to four arms: `kit`, `shadcn` (React), `solidui`, and `html`, which is the same markup by hand in plain Solid.

    npm ci --prefix ../dashboards                         # the only install; Chromium comes from Playwright or CHROMIUM_PATH
    node run.mjs --only Row | node table.mjs              # time, DOM nodes, memory
    node run.mjs | tee now.ndjson | node rank.mjs         # bottlenecks, worst first
    node run.mjs | node compare.mjs base.ndjson           # exit code 1 when something got worse (--limit 1.25)
    node size.mjs | node table.mjs --metric total,over    # weight of a page with one element, and with all
    node run.mjs --arm kit | jq -c 'select(.metric=="mount") | [.value,.element]' | sort -t'[' -k2 -n | tail

`--help` lists the flags. All elements in both profiles took 15 minutes with `--runs 5`; the default is 15 runs.
A failed check is a line with `error`, and every program that reads it ends with 1. Do not run anything else at the same time.

**[RESULTS.md](RESULTS.md)** has the last full run, also where the kit loses.

## Add an element

Add files to `cases/`; nothing else changes. `<Element>.<arm>.tsx` exports either `default`, a component of `{ row }` with one
root element, or `All`, a component of `{ rows }`. Optional exports: `Frame` (what goes around the list), `note` (printed under
the tables), `partial` (how many rows a virtual list must show at least), `trigger`. Leave an arm out when its library has no such recipe.

`<Element>.js` is what all arms share: `count`, `items` (selector of the instances), `shows(row)` and `reads(node)`, whose texts
must be equal after mount and after update, and `opens: { trigger, by, closes, shows }` for things that open.

## What the numbers say

- `mount`: script, style and layout of N instances, plus what they leave for the next frame. `script` is the script part. `update`:
  10 % of the records change. `open` and `close`: one of N. Each is the median, with the middle half in brackets.
- `layout`: style and layout of a mount by the browser's own count, measured apart from `mount`. It also has what
  `content-visibility` puts off until the first frame, which `mount` misses (the kit's ChatBubble).
- `heap`: JavaScript memory per instance after a forced collection. DOM memory outside the JS heap is not in it.
- Bold is the best library. Several are bold when their middle halves overlap; `rank` and `compare` use the same rule.
- `over`: page minus the bare page of the same arm (framework, base stylesheet). `(everything together)` has only the elements that all three
  libraries have.

## What they do not say

- Work is counted, waiting is not: 0 ms timers run at once, and animations are off in every arm. This is not input delay or frame rate.
- Paint and compositing are not counted. `phone` is a desktop processor slowed four times, not a phone.
- The code is warm. The first mount after loading a page is slower.
- `html` is a floor, not a rival: it lacks most of the keyboard and ARIA work, and its CSS is a few lines.
- Looks differ between libraries (padding, borders, font sizes), so their layout work does too.
- `DataTable`: the kit mounts only the rows in view, the others mount all 1,000 because their recipe is a plain table.
- Solid arms have one signal per record, React has memoized rows with keys. An app with another data layer adds its own cost.

- `compare` can raise a false alarm. The same code twice, 5 runs each on a busy machine, gave 3 "worse" out of 28. When `html` got worse
  too, it was the machine. Repeat with more runs before you believe it.

## Sources

`shadcn/ui` is registry `new-york-v4` at b37b8de86abf8da35698ac8a0249118959330ed6, `solidui/ui` is SolidUI at 5294225363635afdd4663c1e376263997421e6d8;
both are unmodified, with their licences beside them. They needed five packages that `bench/dashboards` did not have:
`@base-ui/react`, `cmdk`, `cmdk-solid`, `cn` and `tw-animate-css`.
