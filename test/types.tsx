// Only compiled, never run: what the types of the kit must accept, infer and refuse. Each @ts-expect-error fails when its line starts to pass.
import type { Component, JSX } from "solid-js";
import { ActionMenu, Badge, Calendar, Card, ChatInput, Combobox, DataTable, DatePicker, Dialog, Each, KitButton, KitLink, NavItem, RadioGroup, Row, Segments, Select, Sheet, Slider, Tabs, TextField, Toggle, ToggleGroup, VirtualList, toast, type Column, type DayRange } from "../src/index";

type Same<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
const same = <A, B>(_: Same<A, B>) => undefined;
type City = { value: string; label: string; people: number };
type Order = { id: number; name: string };
declare const cities: readonly City[], orders: Order[], maybe: boolean;
declare const A: Component<Omit<JSX.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: string; end?: boolean; activeClass?: string }>;
declare const element: (node: HTMLButtonElement) => void, field: (node: HTMLInputElement) => void;

export const accepted: JSX.Element[] = [
  // One value or a list of them: the handler gets the same kind.
  <Select label="a" options={cities} value={null} onValueChange={value => same<typeof value, string>(true)} renderOption={city => city.people}/>,
  <Select label="a" options={cities} value={["pl"]} onValueChange={value => same<typeof value, string[]>(true)}/>,
  <Combobox label="a" options={cities} value={["pl"]} onValueChange={value => same<typeof value, string[]>(true)}/>,
  <DatePicker label="a" value={undefined} onValueChange={day => same<typeof day, string>(true)}/>,
  <DatePicker label="a" range value={{}} onValueChange={days => same<typeof days, DayRange>(true)}/>,
  <Calendar label="a" range value={{}} onValueChange={days => same<typeof days, DayRange>(true)}/>,
  // Names of choices stay names, not strings.
  <Segments label="a" value={"buy" as "buy" | "sell"} options={[{ value: "buy", label: "Buy" }, { value: "sell", label: "Sell" }]} onChange={side => same<typeof side, "buy" | "sell">(true)}/>,
  <RadioGroup label="a" value={"x" as "x" | "y"} options={[{ value: "x", label: "X" }]} onChange={value => same<typeof value, "x" | "y">(true)}/>,
  // Records keep their type in every callback.
  <DataTable label="a" rows={orders} by={order => order.id} columns={[{ id: "name", head: "Name", cell: order => order().name, sort: order => order.name }]}/>,
  <VirtualList label="a" of={orders} by={order => order.id} size={40}>{(order, index) => <Row title={order().name} value={index()}/>}</VirtualList>,
  <Each of={orders} by={order => order.id}>{order => order().name}</Each>,
  // Attributes of the element, its ref, data-* and Solid's own directives of attributes.
  <KitButton ref={element} type="submit" data-id={1} aria-pressed={maybe} onClick={event => event.currentTarget.form} classList={{ on: maybe }}>x</KitButton>,
  <TextField ref={field} label="a" autocomplete="email" inputMode="email" onInput={event => event.currentTarget.value}/>,
  <Card as="section" parts={{ title: { "data-title": "" } }} on:scroll={() => undefined}/>,
  <KitLink as={props => <a {...props}/>} href="/">x</KitLink>, <KitLink href="/" target="_blank" arrow>x</KitLink>,
  // With a router's link the block takes what the router takes.
  <KitLink as={A} href="/" end activeClass="on" look="quiet">x</KitLink>, <NavItem as={A} href="/" end icon="x">x</NavItem>, <NavItem href="/">x</NavItem>, <NavItem onClick={() => undefined}>x</NavItem>,
  // Nothing chosen yet, and the page says so with undefined.
  <Select label="a" options={cities} value={maybe ? "pl" : undefined} onValueChange={value => same<typeof value, string>(true)}/>, <Combobox<City> label="a" options={cities} value="pl" onValueChange={(value, city) => same<[typeof value, typeof city], [string, City]>(true)}/>,
  // `undefined` is the same as not given.
  <Badge tone={maybe ? "up" : undefined}>x</Badge>, <Dialog open title="a" onClose={maybe ? () => undefined : undefined}/>, <Sheet open title="a" side={maybe ? "left" : undefined} onClose={() => undefined}/>,
];
toast("a", { actions: close => <KitButton onClick={close}>x</KitButton> });
const columns: Column<Order>[] = [{ id: "a", head: "A", cell: order => order().id }];

export const refused: unknown[] = [
  columns,
  // @ts-expect-error a tone that does not exist
  <Badge tone="blue">x</Badge>,
  // @ts-expect-error a control without a name
  <TextField type="text"/>,
  // @ts-expect-error the router's link has no such thing
  <KitLink as={A} href="/" ends>x</KitLink>,
  // @ts-expect-error a window without a title
  <Dialog open onClose={() => undefined}/>,
  // @ts-expect-error one value, but the handler wants a list
  <Select label="a" options={cities} value={null} onValueChange={(value: string[]) => value}/>,
  // @ts-expect-error a range needs a range
  <DatePicker label="a" range value="2026-01-01" onValueChange={() => undefined}/>,
  // @ts-expect-error not one of the choices
  <Segments label="a" value="buy" options={[{ value: "buy", label: "Buy" }]} onChange={(side: "sell") => side}/>,
  // @ts-expect-error a field the record does not have
  <DataTable label="a" rows={orders} by={order => order.id} columns={[{ id: "x", head: "X", cell: order => order().price }]}/>,
  // @ts-expect-error a list has to say how to name its rows
  <Each of={orders}>{order => order().name}</Each>,
  // @ts-expect-error a value that is not a number
  <Slider label="a" value="4" min={0} max={9} onInput={() => undefined}/>,
  // @ts-expect-error nowhere to send to
  <ChatInput label="a" value="" onInput={() => undefined}/>,
];
export const more = [Tabs, Toggle, ToggleGroup, ActionMenu];
