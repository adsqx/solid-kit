// Settings: tabs, a form that says what is wrong, switches, a table of devices.
import { For, createSignal } from "solid-js";
import { Alert, Badge, Card, Checkbox, KitButton, RadioGroup, SelectField, Slider, Switch, Table, Tabs, TabsList, TabsPanel, TabsTrigger, TextAreaField, TextField } from "./kit";

export default function Settings() {
  const [mail, setMail] = createSignal("ida@"), [round, setRound] = createSignal(5), [say, setSay] = createSignal("short"), wrong = () => /.+@.+\..+/.test(mail()) ? undefined : "This address is not complete.";
  return <main class="t-main t-narrow">
    <header class="t-head"><div/><div><span class="kit-eyebrow">Oak &amp; Quay</span><h1>Settings</h1></div><div class="t-actions"><KitButton>Discard</KitButton><KitButton look="solid" disabled={Boolean(wrong())}>Save</KitButton></div></header>
    <Tabs defaultValue="you"><TabsList aria-label="Settings"><For each={[["you", "You"], ["assistant", "Assistant"], ["safety", "Safety"]]}>{([value, label]) => <TabsTrigger value={value!}>{label}</TabsTrigger>}</For></TabsList>
      <TabsPanel value="you"><div class="t-stack">
        <Card title="About you" hint="People you pay see your name."><div class="t-form"><TextField label="Name" value="Ida Berg"/><TextField label="E-mail" type="email" value={mail()} onInput={event => setMail(event.currentTarget.value)} error={wrong()}/><SelectField label="Language"><option>English</option><option>Polski</option></SelectField><TextField label="Phone" value="+48 600 100 200"/><TextAreaField label="Note on invoices" rootClass="t-whole" rows={3} value="Thank you. Please pay within 14 days."/></div></Card>
        <Card title="Notices"><div class="t-stack"><Switch checked hint="At once, for every payment.">Payments</Switch><Switch checked hint="Every Monday morning.">Summary of the week</Switch><Switch hint="Two or three times a year.">News about the product</Switch></div></Card>
      </div></TabsPanel>
      <TabsPanel value="assistant"><div class="t-stack">
        <Card title="How it talks"><RadioGroup label="Answers" value={say()} onChange={setSay} options={[{ value: "short", label: "Short", hint: "The number, then one reason." }, { value: "full", label: "Full", hint: "Every step and every source." }]}/></Card>
        <Card title="Round up" hint="What is left of each payment goes to savings."><Slider label="Up to the next" text={round() + " zł"} min={1} max={10} value={round()} onInput={setRound}/></Card>
        <Card title="What it may read"><div class="t-stack"><Checkbox checked>Accounts</Checkbox><Checkbox checked>Cards</Checkbox><Checkbox>Investments</Checkbox></div></Card>
      </div></TabsPanel>
      <TabsPanel value="safety"><div class="t-stack">
        <Alert title="Turn on a second step" actions={<KitButton look="solid">Turn on</KitButton>}>A code from your phone, next to the password.</Alert>
        <Card title="Devices"><Table label="Devices" stack head={<tr><th>Device</th><th>Place</th><th>Last seen</th></tr>}><For each={[["This laptop", "Warsaw", "now"], ["Phone", "Warsaw", "9:12"], ["Tablet", "Lisbon", "3 weeks ago"]]}>{([name, place, seen], index) => <tr><th>{name} {index() === 0 && <Badge tone="up">You are here</Badge>}</th><td data-label="Place">{place}</td><td data-label="Last seen">{seen}</td></tr>}</For></Table></Card>
      </div></TabsPanel>
    </Tabs>
  </main>;
}
