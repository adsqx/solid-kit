// The front page of a product: a hand of cards, stickers that can be moved about, a strip of partners, prices.
import { For, createSignal } from "solid-js";
import { Accordion, Badge, Card, Fan, KitButton, KitLink, Marker, Marquee, Segments, Stamp, Stat, Sticker, TextField } from "./kit";

const cards = [["Everyday", "0% abroad", "4081"], ["Reserve", "4.1% a year", "7720"], ["Studio", "Invoices built in", "1936"]] as const;
const plans = [
  { name: "Start", price: [0, 0], for: "One account and one card.", has: ["Free transfers", "Instant alerts", "One savings pot"] },
  { name: "Plus", price: [9, 7], for: "For a household that plans.", has: ["Everything in Start", "4.1% on savings", "The assistant", "Four cards"], best: true },
  { name: "Studio", price: [24, 19], for: "For people with invoices.", has: ["Everything in Plus", "Invoices and VAT", "Two seats"] },
];

export default function Landing() {
  const [pay, setPay] = createSignal("month"), price = (plan: typeof plans[number]) => plan.price[pay() === "year" ? 1 : 0];
  return <div class="t-page">
    <header class="t-bar"><strong class="t-brand">Oak &amp; Quay</strong><nav aria-label="Main"><KitLink href="#plans">Plans</KitLink><KitLink href="#ask">Questions</KitLink></nav><KitButton look="solid">Open an account</KitButton></header>
    <section class="t-hero">
      <div><Badge tone="accent">New: an assistant that reads your statements</Badge>
        <h1 class="t-title">The bank that <Marker motion>answers back.</Marker></h1>
        <p>Ask what you can afford, and get a number with its reasons. Accounts, cards and savings in one place.</p>
        <div class="t-row"><KitButton look="solid">Open an account</KitButton><KitButton>See a demo</KitButton></div>
        <div class="t-figures"><Stat label="Clients" value="1.2" unit="million"/><Stat label="On savings" value="4.1" unit="%"/><Stat label="To open" value="6" unit="min"/></div></div>
      <div class="t-stage">
        <Fan><For each={cards}>{([name, note, tail], index) => <Card as="div" tone={index() === 1 ? "accent" : "raised"} class="t-bank-card" data-theme={index() === 2 ? "dark" : undefined} tabIndex={0} label={name}><span class="t-chip"/><strong class="t-brand">{name}</strong><span>{note}</span><small>•••• {tail}</small></Card>}</For></Fan>
        <Sticker class="t-s1" shape="burst" motion="stick" movable turn={-12}>No<br/>fees</Sticker><Sticker class="t-s2" motion="float" movable turn={7} tone="ink">Pay in 40 currencies</Sticker><Sticker class="t-s3" shape="tape" motion="sway" turn={-4}>Try to move the stickers</Sticker>
        <Stamp class="t-s4" text="PROTECTED DEPOSITS · €100,000 · " center="✓" motion="spin"/>
      </div>
    </section>
    <Marquee class="t-strip" label="Works with"><For each={["Phone payments", "Instant transfers", "Card terminals", "Payroll", "Invoices", "Bookkeeping", "Open banking"]}>{name => <span class="t-brand">{name}</span>}</For></Marquee>
    <section class="t-three">
      <Card eyebrow="01" title="Ask in your own words" hint="“Can I pay this and still save?” The answer comes with the sums it used."/>
      <Card eyebrow="02" title="See where it goes" hint="Spending sorts itself, and you can move a payment with one press."/>
      <Card eyebrow="03" title="Save without trying" hint="Round up, or put a part of each salary away on the day it lands."/>
    </section>
    <section class="t-block" id="plans"><div class="t-head"><div/><div><span class="kit-eyebrow">Plans</span><h2 class="t-title">Pay for what you use</h2></div><Segments label="Billing" value={pay()} onChange={setPay} options={[{ value: "month", label: "Monthly" }, { value: "year", label: "Yearly" }]}/></div>
      <div class="t-three"><For each={plans}>{plan => <Card tone={plan.best ? "accent" : "plain"} title={plan.name} hint={plan.for} actions={plan.best && <Badge tone="up">Most chosen</Badge>} class="t-price">
        <Stat size="l" label={pay() === "year" ? "A month, paid yearly" : "A month"} value={"€" + price(plan)}/><ul><For each={plan.has}>{item => <li>{item}</li>}</For></ul><KitButton look={plan.best ? "solid" : "soft"}>Choose {plan.name}</KitButton></Card>}</For></div></section>
    <section class="t-block t-two" id="ask"><div><span class="kit-eyebrow">Questions</span><h2 class="t-title">Before you ask</h2></div>
      <Accordion single items={[{ id: "safe", title: "Is my money safe?", body: "Deposits are protected up to €100,000 per client.", open: true }, { id: "ai", title: "What does the assistant see?", body: "Only the accounts that you share with it, and you can take that back at any time." }, { id: "leave", title: "Can I leave?", body: "Yes, on any day. We move your payments to the new bank." }]}/></section>
    <Card class="t-call" tone="accent"><Sticker class="t-pin" shape="round" motion="float" movable turn={10}>6 min</Sticker><h2 class="t-title">Open it over a coffee</h2><form class="t-row" onSubmit={event => event.preventDefault()}><TextField label="E-mail" type="email" placeholder="you@company.com" rootClass="t-mail"/><KitButton look="solid" type="submit">Start</KitButton></form></Card>
    <footer class="t-foot"><strong class="t-brand">Oak &amp; Quay</strong><p>An example page. No bank stands behind it.</p></footer>
  </div>;
}
