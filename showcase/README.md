# Component catalogs

Solid Kit, Angular Kit and React Kit share one documentation shell, one ordered
inventory and one preview data contract. The overview is at `/` and the
complete catalog is at `/components/`. Terminal and Light preferences persist
from the overview into the catalog. Every entry has a stable URL
(`/components/<name>/`), its live native implementation, runnable source,
component-specific instructions, and a public API reference.

## Build from this checkout

```sh
npm ci
node showcase/run.mjs
```

This produces three static deploy roots in `dist/catalogs`: `solid-kit`,
`angular-kit`, and `react-kit`. A component example is mounted by its native
framework; pages do not embed another framework's demo. The index needs no
framework runtime. Cloudflare deployment and credentials are not part of this
checkout.

Each deploy root includes an installable, versioned tarball under `downloads/`.
These are preview builds, not npm registry releases. Examples import the
package root: `@adsq/solid-kit`, `@adsq/angular-kit`, or `@adsq/react-kit`.
The original Git package's adapter subpaths remain available for existing users.

To run the Playwright smoke tests, set `CHROMIUM_PATH` to an installed Chromium
binary and run `node showcase/run.mjs --test`. The suite covers deep links,
preview loading, theme and representative keyboard interactions on desktop and
mobile emulation. Pixel comparisons are a separate tool and not a performance
benchmark.

Change the component inventory in `src/catalog.mjs`, the shared presentation in
`src/catalog.css`, and the corresponding native examples in each framework
source. Keep labels, initial state and formatting the same across all three.
API tables come from the TypeScript checker and the compiled Angular
declarations, not from demo fixture props.

For the default-state visual comparison, with Pillow available:
```sh
KIT_CATALOG_SCREENSHOTS=/tmp/kit-visual node showcase/run.mjs --visual
python3 showcase/visual-diff.py /tmp/kit-visual
```
Set `KIT_WIDTHS=1280,390` or `KIT_THEME=light` to change the profiles.

### Showcase skins

The Style selector has Default, the kit without a skin, and every file of `src/skins/`. A page fetches only the skin it wears: `build-catalog.mjs` joins the skin with `showcase/src/skins/<name>.css`, what the documentation around the examples adds to it. Appearance (Dark or Light) is a separate preference, and choosing a skin does not mount a different component. The choice is kept per host, and links to the other frameworks carry it.

`/templates/` on every site is `templates/` of this repository, built by Vite. The pictures on the front page are `src/shots/*.webp`; `node showcase/shots.mjs` after `npx vite build templates` takes them again.
