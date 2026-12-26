// The page of async.browser.mjs: blocks of the kit over what only Solid 2 has. The test answers every question itself.
import { Errored, Loading, action, createMemo, createOptimistic, createSignal, isPending, refresh } from "solid-js";
import { render } from "@solidjs/web";
import { Combobox, DataTable, Dialog, KitButton, Select, TextField, Toaster, Wait, toast } from "../src/index";
import "../src/tokens.css";

type City = { id: number; name: string; people: number };
type Question = { about: string; ok: (value: unknown) => void; no: (error: Error) => void };
const open: Question[] = [], asked: string[] = [];
const ask = <T,>(about: string) => new Promise<T>((ok, no) => { asked.push(about); open.push({ about, ok: ok as Question["ok"], no }); });
const take = (about: string) => open.splice(open.findIndex(one => one.about === about), 1)[0]!;
Object.assign(window, { asked, hush: () => toast.close(), waiting: () => open.map(one => one.about), answer: (about: string, value?: unknown) => take(about).ok(value), refuse: (about: string) => take(about).no(Error("No connection")) });

function Page() {
  const [country, setCountry] = createSignal("pl"), [words, setWords] = createSignal(""), [city, setCity] = createSignal("");
  const rows = createMemo(() => ask<City[]>("rows " + country()));
  const cities = createMemo(() => ask<{ value: string; label: string }[]>("cities " + country()));
  const found = createMemo(() => words() ? ask<{ value: string; label: string }[]>("found " + words()) : []);
  const [picked, setPicked] = createSignal<Set<string | number>>(new Set());
  const [editing, setEditing] = createSignal<City>(), [busy, setBusy] = createOptimistic(false), [person, setPerson] = createSignal<string | null>(null);
  let name = "";
  const edit = action(function* (row: City) { setEditing(row); yield ask("lock " + row.id); });
  const save = action(function* () { setBusy(true); yield ask("save " + name); setEditing(undefined); toast("Written down", { time: 0 }); yield refresh(rows); });
  const slow = action(function* () { toast("Begun", { time: 0 }); yield ask("slow"); toast("Ended", { time: 0 }); });
  return <>
    <Select label="Country" value={country()} onValueChange={setCountry} options={[{ value: "pl", label: "Poland" }, { value: "se", label: "Sweden" }]}/>
    <Errored fallback={(error, reset) => <p role="alert">{String((error() as Error).message)} <KitButton onClick={() => { void refresh(rows).catch(() => {}); reset(); }}>Again</KitButton></p>}>
      <Loading fallback={<Wait label="Rows"/>}>
        <DataTable label="Cities" rows={rows()} by={row => row.id} loading={isPending(rows)} selected={picked()} onSelectedChange={setPicked} selectLabel={row => row.name} columns={[
          { id: "name", head: "Name", sort: row => row.name, cell: row => row().name },
          { id: "people", head: "People", sort: row => row.people, cell: row => row().people },
          { id: "edit", head: "Edit", cell: row => <KitButton onClick={() => void edit(row()).then(() => toast("Yours", { time: 0 }))}>{"Edit " + row().name}</KitButton> },
        ]}/>
      </Loading>
    </Errored>
    <Loading fallback={<Wait label="Choices"/>}><Select label="City" placeholder="Any" value={city()} onValueChange={setCity} options={cities()}/></Loading>
    <Loading fallback={<Wait label="People"/>}><Combobox label="Person" value={person()} onValueChange={setPerson} options={found()} onQuery={setWords} loading={isPending(found)}/></Loading>
    <KitButton onClick={() => void slow()}>Slow</KitButton>
    <KitButton onClick={() => toast("Beside", { time: 0 })}>Beside</KitButton>
    <Dialog open={Boolean(editing())} title={"Edit " + (editing()?.name ?? "")} closeLabel="Close" onClose={() => setEditing(undefined)}
      footer={<KitButton look="solid" busy={busy()} onClick={() => void save().then(() => toast("Saved " + name, { time: 0 }))}>Save</KitButton>}>
      <TextField label="Name" value={editing()?.name ?? ""} onInput={event => { name = event.currentTarget.value; }}/>
    </Dialog>
    <Toaster/>
  </>;
}
render(() => <Page/>, document.getElementById("app")!);
