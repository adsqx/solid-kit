import { createSignal, createMemo, For } from "solid-js";
import { RankedTable, sortRows } from "rank-table";
import { render } from "solid-js/web";
import {
  Card,
  KitButton,
  TextField,
  Each,
  Dialog,
} from "@adsq/solid-kit";
import "@adsq/solid-kit/tokens.css";
import { skin, createTickStep } from "../shared/data";
import { createLedger } from "../solid-ledger";
import { runRankUpdate } from "../shared/rank-focus.js";
import "../shared/site.css";
function App() {
  const step = createTickStep();
  const [query, q] = createSignal(""),
    [mode, m] = createSignal("analytics"),
    [sort, s] = createSignal(false),
    [theme, t] = createSignal("studio"),
    [selected, select] = createSignal(null);
  const { items, entry, summary, group, scale, update } = createLedger(query, mode, sort, selected, sortRows);
  return (
    <main>
      <div class="eyebrow">LEDGER / WORKSPACE</div>
      <h1>{mode() === "analytics" ? "Activity ledger" : "Operations queue"}</h1>
      <p>Deterministic sample data · 240 accounts</p>
      <div class="skin-line" />
      <div class="tools">
        <KitButton
          class="action"
          look="solid"
          onClick={() => m(mode() === "analytics" ? "operations" : "analytics")}
        >
          Switch view
        </KitButton>
        <KitButton
          class="action"
          onClick={() => {
            const next = theme() === "studio" ? "terminal" : "studio";
            skin(next);
            t(next);
          }}
        >
          Change skin
        </KitButton>
        <KitButton class="action" onClick={() => runRankUpdate(sort(), () => update(step()))}>
          Update values
        </KitButton>
      </div>
      <section class="metrics" aria-label="Summary">
        <For each={[0, 1, 2]}>
          {(i) => {
            const cell = createMemo(() => summary()[i]);
            return (
              <Card class="panel" title={cell()[0]}>
                <b class="metric">{cell()[1]}</b>
              </Card>
            );
          }}
        </For>
      </section>
      <section class="panel distribution">
        <h2>{mode() === "operations" ? "Queue stages" : "Units by region"}</h2>
        <ul class={mode() === "operations" ? "stages" : "bars"}>
          <Each of={group()} by={(v) => v[0]}>
            {(v) => (
              <li>
                <span>{v()[0]}</span>
                <meter aria-label={v()[0]} value={v()[1]} max={scale()} />
                <b>{v()[1]}</b>
              </li>
            )}
          </Each>
        </ul>
      </section>
      <div class="panel">
        <TextField
          label="Filter accounts"
          type="search"
          hint="Try a city name."
          error={
            query().length === 1
              ? "Enter at least two characters for a narrower match."
              : undefined
          }
          value={query()}
          onInput={(e) => q(e.currentTarget.value)}
        />
      </div>
      <section class="panel table-panel">
        <div class="tools">
          <KitButton
            class="action"
            aria-pressed={sort()}
            onClick={() => s(!sort())}
          >
            Sort by units
          </KitButton>
          <output>{items().length} accounts</output>
        </div>
        <RankedTable of={items()} by={row => row.id}
          label="Accounts"
          class="data-table"
          head={
            <tr>
              {["Account", "Units", "Details"].map((x) => (
                <th scope="col">{x}</th>
              ))}
            </tr>
          }
        >
          {(row) => (
            <tr data-id={row().id}>
              <td>{row().name}</td>
              <td>{(globalThis.__ledgerGraph && globalThis.__ledgerGraph.reads++, row().value)}</td>
              <td>
                <KitButton
                  class="action"
                  aria-label={"Inspect " + row().name}
                  onClick={() => select(row().id)}
                >
                  Inspect
                </KitButton>
              </td>
            </tr>
          )}
        </RankedTable>
      </section>
      <Dialog
        open={selected() !== null}
        title="Account details"
        closeLabel="Close"
        onClose={() => select(null)}
      >
        <p>
          {entry()?.name} · {entry()?.value} units
        </p>
      </Dialog>
    </main>
  );
}
render(App, document.getElementById("app"));
