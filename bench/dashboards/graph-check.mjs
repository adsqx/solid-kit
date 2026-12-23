import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { resolve } from "node:path";
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
try {
  for (const arm of ["baseline", "solid"]) {
    const server = await preview({
      configFile: resolve("vite." + arm + ".mjs"),
      preview: {host: "127.0.0.1", port: 4195 }
    });
    try {
      const pg = await browser.newPage();
      await pg.addInitScript(() => { globalThis.__ledgerGraph = {lists:0, reads:0}; });
      await pg.goto(server.resolvedUrls.local[0]);
      const rows = pg.locator("tbody tr");
      await rows.first().waitFor();
      assert.equal(await rows.count(), 240);
      const measured = await pg.evaluate(async () => {
        const tbody = document.querySelector("tbody");
        let text = 0, child = 0;
        const obs = new MutationObserver(records => records.forEach(m => {
          if (m.target.nodeType === 3 && m.type === "characterData") text++;
          if (m.type === "childList" && (m.target.nodeName === "TBODY" || m.addedNodes[0]?.nodeName === "TR")) child++;
        }));
        obs.observe(tbody, {childList:true, characterData:true, subtree:true});
        const {reads, lists} = globalThis.__ledgerGraph;
        [...document.querySelectorAll("button")].find(x => x.textContent === "Update values").click();
        await Promise.resolve();
        obs.disconnect();
        return { rowOrValueReads:globalThis.__ledgerGraph.reads - reads, listRecomputations:globalThis.__ledgerGraph.lists - lists, textMutations:text, rowReplacements:child };
      });
      console.log(arm, JSON.stringify(measured));
      if (arm === "solid") {
        assert.equal(measured.listRecomputations, 0);
        assert.equal(measured.rowOrValueReads, 40);
        assert.equal(measured.rowReplacements, 0);
      } else assert.ok(measured.rowOrValueReads >= 240);
      await pg.close();
    } finally { await server.close(); }
  }
} finally { await browser.close(); }
