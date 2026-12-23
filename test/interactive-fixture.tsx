import { createSignal } from "solid-js";
import { render } from "solid-js/web";
import { ActionMenu, Combobox, Tabs, TabsList, TabsPanel, TabsTrigger, Card, Rows, Row, Notifications, TextAreaField, SelectField, Wait, Table } from "../src/index";
const [status, setStatus] = createSignal("");
const [value, setValue] = createSignal<string | null>(null);
const options = [
  { value:"pl", label:"Łódź" }, { value:"uk", label:"London" }, { value:"ee", label:"Tallinn",disabled:true },
  { value:"fr", label:"Paris" }, {value:"it", label:"Roma"},
];
const actions = [
  {id:"research",label:"Research",onSelect:()=>setStatus("Research")},
  {id:"hidden",label:"Restricted",disabled:true,onSelect:()=>setStatus("Restricted")},
  {id:"alerts",label:"Alerts",onSelect:()=>setStatus("Alerts")},
  {id:"account",label:"Account",onSelect:()=>setStatus("Account")},
];
const [notices, setNotices] = createSignal([{id:"market", title:"Market alert", note:"Volume tripled", unread:true}]);
const [skin, changeSkin] = createSignal(false);
const [wideTable, setWideTable] = createSignal(false);
const [saved, save] = createSignal("");
render(()=><main>
  <h1>Interactive fixtures</h1>
  <div style={{display:"flex","justify-content":"end"}}>
    <Notifications items={notices()} label="Notifications" unreadLabel={count => `Notifications, ${count} unread`}
      empty="You're caught up" triggerProps={{class:"bell", "data-testid":"bell", classList:{"bell-skin":skin()}}}
      cardProps={{id:"notice-card","data-testid":"card"}}
      renderRow={notice => <Row title={notice.title} note={notice.note} parts={{main:{class:"notice-copy"}}}/>}
      actions={<button type="button" onClick={()=>setNotices([])}>Clear notifications</button>} />
  </div>
  <button type="button" onClick={()=>changeSkin(!skin())}>Toggle custom class</button>
  <Card as="form" title="Preferences" parts={{title:{class:"preferences-title"}, footer:{class:"preferences-footer"}}}
    onSubmit={event => {
      event.preventDefault();
      if (!(event.currentTarget instanceof HTMLFormElement)) return;
      const fields = new FormData(event.currentTarget);
      save(`${fields.get("note")} / ${fields.get("frequency")}`);
    }}
    footer={<button type="submit">Save preferences</button>}>
    <TextAreaField id="note" name="note" label="Note" required hint="Use plain text."
      class="custom-input" parts={{label:{class:"notes-label"}, error:{"data-testid":"validation"}}}/>
    <SelectField id="frequency" name="frequency" label="Frequency"><option value="daily">Daily</option><option value="weekly">Weekly</option></SelectField>
    <output id="saved">{saved()}</output>
  </Card>
  <Wait data-testid="styled-wait" label="Loading" class="wait-alt" style={{"--kit-radius":"2px"}}/>
  <Tabs defaultValue="overview" activationMode="manual" style={{"--kit-radius":"2px"}}>
    <TabsList aria-label="Dashboard tabs">
      <TabsTrigger value="overview">Overview</TabsTrigger>
      <TabsTrigger value="disabled" disabled>Disabled</TabsTrigger>
      <TabsTrigger value="trades">Trades</TabsTrigger>
    </TabsList>
    <TabsPanel value="overview"><input aria-label="Persistent tab value"/></TabsPanel>
    <TabsPanel value="disabled">Not available</TabsPanel>
    <TabsPanel value="trades">Trades view</TabsPanel>
  </Tabs>
  <Tabs defaultValue="first" orientation="vertical" loop={false}>
    <TabsList aria-label="Settings tabs"><TabsTrigger value="first">First</TabsTrigger><TabsTrigger value="second">Second</TabsTrigger></TabsList>
    <TabsPanel value="first">First tab</TabsPanel><TabsPanel value="second">Second tab</TabsPanel>
  </Tabs>
  <ActionMenu label="Account actions" actions={actions} align="start" />
  <button id="outside">Outside menu</button>
  <Combobox label="City" options={options} value={value()} onValueChange={setValue} noResults="No cities found"
    style={{"--kit-radius":"3px"}} renderOption={option=><span data-rendered={option.value}>{option.label}</span>}/>
  <button id="tail">After combobox</button>
  <output id="selected">{status()} | {value()}</output>
  <button type="button" onClick={()=>setWideTable(!wideTable())}>Toggle table width</button>
  <div style={{width:"240px","max-width":"100%"}}>
    <Table label="Quote history" ref={element => { element.dataset.outerRef = "ok"; }}
      parts={{table:{style:{"min-width":wideTable() ? "540px" : "0px"},ref:element=>{element.dataset.innerRef="ok";}}}}
      head={<tr><th scope="col">Symbol</th><th scope="col">Units</th></tr>}>
      <tr><td>Alpha</td><td>103</td></tr>
      <tr><td>Beta</td><td>214</td></tr>
    </Table>
  </div>
</main>, document.getElementById("app")!);
