// The page that a server renders and the browser then takes over: every block once, with live ones among them.
import { For, createSignal } from "solid-js";
import * as k from "../src/index";
import { catalog } from "./catalog";
import { Dressed } from "./parts";

const own = { class: "own", style: {}, "data-own": "yes" }, cities = [{ value: "pl", label: "Łódź" }, { value: "de", label: "Berlin" }];
export function App() {
  const [count, setCount] = createSignal(0), [city, setCity] = createSignal<string | null>("pl"), [open, setOpen] = createSignal(false);
  return <main>
    <For each={Object.entries(catalog)}>{([name, make]) => <section data-block={name}>{make(own, slot => <i data-slot={slot}>{slot}</i>)}</section>}</For>
    <Dressed live="mine"/>
    <k.RankedTable id="live-ranks" label="Live ranks" head={<tr><th>Place</th></tr>}
      of={count() === 1 ? [cities[1]!, { value: "pl", label: "Warsaw" }, { value: "it", label: "Rome" }] : count() === 2 ? [] : cities}
      by={city => city.value} fallback={<tr><td>Empty</td></tr>}>
      {(city, index) => <tr data-city={city().value}><td>{index() + 1}. {city().label}</td></tr>}
    </k.RankedTable>
    <k.Card id="hostile" title="Hostile" parts={{ title: { title: `"></i><img src=x onerror="hurt()">` } }}/>
    <k.Calendar label="Today" value={undefined} jump onValueChange={() => undefined}/>
    <k.KitButton onClick={() => setCount(count() + 1)}>Count {count()}</k.KitButton>
    <k.Card title={<>Live {count()}</>} hint={count() > 1 ? "Two" : undefined}>Card</k.Card>
    <k.Select label="Live city" options={cities} value={city()} onValueChange={setCity}/>
    <k.KitButton onClick={() => setOpen(true)}>Open live</k.KitButton>
    <k.Dialog open={open()} title="Live dialog" closeLabel="Close live" onClose={() => setOpen(false)}>Inside</k.Dialog>
  </main>;
}
