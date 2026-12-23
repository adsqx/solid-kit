import { test } from "node:test";
import assert from "node:assert/strict";
import { solidKitLayer, solidKitUnstyled } from "../vite.js";

test("the style plugins only transform Solid Kit CSS", () => {
  const css = ".example {}";
  for (const id of ["/app/node_modules/@adsq/solid-kit/src/card.css?v=1", String.raw`C:\dev\@adsq\solid-kit\src\button.css`]) {
    assert.equal(solidKitUnstyled().transform(css, id).code, "");
    assert.equal(solidKitLayer("ui").transform(css, id).code, `@layer ui {\n${css}\n}`);
  }
  for (const id of ["/app/src/card.css", "/app/@adsq/solid-kit/src/card.tsx", "/app/@adsq/solid-kit/other/card.css"]) {
    assert.equal(solidKitUnstyled().transform(css, id), undefined);
    assert.equal(solidKitLayer().transform(css, id), undefined);
  }
});
