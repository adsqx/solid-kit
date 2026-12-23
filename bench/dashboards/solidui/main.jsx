import { createSignal, createMemo, For } from "solid-js";
import { render } from "solid-js/web";
import { Button } from "./ui/button";
import { Card, CardTitle, CardHeader, CardContent } from "./ui/card";
import { TextField, TextFieldLabel, TextFieldInput, TextFieldDescription, TextFieldErrorMessage } from "./ui/text-field";
import { Table, TableHeader, TableBody, TableRow, TableCell, TableHead } from "./ui/table";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "./ui/dialog";
import { skin, createTickStep } from "../shared/data";
import { createLedger } from "../solid-ledger";
import "./theme.css";
import { runRankUpdate } from "../shared/rank-focus.js";
import "../shared/site.css";
function App() {
  const step = createTickStep();
  const [query, q] = createSignal(""),
    [mode, m] = createSignal("analytics"),
    [sort, s] = createSignal(false),
    [theme, t] = createSignal("studio"),
    [selected, select] = createSignal(null);
  const { items, entry, summary, group, scale, update } = createLedger(query, mode, sort, selected);
  let opener;
  return (
    <main>
      <div class="eyebrow">LEDGER / WORKSPACE</div>
      <h1>{mode() === "analytics" ? "Activity ledger" : "Operations queue"}</h1>
      <p>Deterministic sample data · 240 accounts</p>
      <div class="skin-line" />
      <div class="tools">
        <Button
          class="action"
          variant="default"
          onClick={() => m(mode() === "analytics" ? "operations" : "analytics")}
        >
          Switch view
        </Button>
        <Button
          class="action"
          onClick={() => {
            const next = theme() === "studio" ? "terminal" : "studio";
            skin(next);
            t(next);
          }}
        >
          Change skin
        </Button>
        <Button class="action" onClick={() => runRankUpdate(sort(), () => update(step()))}>
          Update values
        </Button>
      </div>
      <section class="metrics" aria-label="Summary">
        <For each={[0, 1, 2]}>
          {(i) => {
            const cell = createMemo(() => summary()[i]);
            return (
              <Card class="panel">
                <CardHeader><CardTitle>{cell()[0]}</CardTitle></CardHeader>
                <CardContent class="metric">{cell()[1]}</CardContent>
              </Card>
            );
          }}
        </For>
      </section>
      <section class="panel distribution">
        <h2>{mode() === "operations" ? "Queue stages" : "Units by region"}</h2>
        <ul class={mode() === "operations" ? "stages" : "bars"}>
          <For each={group()}>
            {(v) => (
              <li>
                <span>{v[0]}</span>
                <meter aria-label={v[0]} value={v[1]} max={scale()} />
                <b>{v[1]}</b>
              </li>
            )}
          </For>
        </ul>
      </section>
      <div class="panel">
        <TextField value={query()} onChange={q} validationState={query().length === 1 ? "invalid" : "valid"}>
          <TextFieldLabel>Filter accounts</TextFieldLabel>
          <TextFieldInput type="search" />
          <TextFieldDescription>Try a city name.</TextFieldDescription>
          <TextFieldErrorMessage>Enter at least two characters for a narrower match.</TextFieldErrorMessage>
        </TextField>
      </div>
      <section class="panel table-panel">
        <div class="tools">
          <Button
            class="action"
            aria-pressed={sort()}
            onClick={() => s(!sort())}
          >
            Sort by units
          </Button>
          <output>{items().length} accounts</output>
        </div>
        <Table class="data-table">
          <TableHeader><TableRow><For each={["Account","Units","Details"]}>{x => <TableHead scope="col">{x}</TableHead>}</For></TableRow></TableHeader>
          <TableBody><For each={items()}>{r => (
            <TableRow data-id={r.id}>
              <TableCell>{r.name}</TableCell><TableCell>{r.value}</TableCell>
              <TableCell><Button class="action" size="sm" variant="outline" aria-label={"Inspect " + r.name} onClick={e => {opener = e.currentTarget; select(r.id);}}>Inspect</Button></TableCell>
            </TableRow>
          )}</For></TableBody>
        </Table>
      </section>
      <Dialog open={selected() !== null} onOpenChange={v => {if (!v) select(null);}}>
        <DialogContent onCloseAutoFocus={e => {e.preventDefault(); opener?.focus({preventScroll:true});}}>
          <DialogTitle>Account details</DialogTitle>
          <DialogDescription>{entry()?.name} · {entry()?.value} units</DialogDescription>
        </DialogContent>
      </Dialog>
    </main>
  );
}
render(App, document.getElementById("app"));
