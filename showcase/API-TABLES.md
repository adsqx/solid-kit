# Catalog API tables

Run `node showcase/run.mjs` from the repository root after `npm ci`.
The build generates the API tables from that checkout, then embeds them in
the component pages. There is no generated API JSON committed to this repo.

Solid and React rows come from TypeScript signatures: kit-authored
properties first, then a small subset of native attributes. See the
upstream JSX types for native attributes that are not listed.

Angular rows come from the compiled template metadata for public inputs,
outputs, forwarded directives and explicit projection slots. An Angular
icon entry is an SVG path you bind to the shared Icon directive. The
Angular RankedTable example uses the standalone RankedRow template
directive to keep rows keyed during reordering.

The shared catalog documents corresponding controls across the three
frameworks. It does not claim that their public type signatures are the same.
