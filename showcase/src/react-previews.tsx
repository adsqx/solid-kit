import { useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import * as k from "../upstream/adapters/react/index";
import "../upstream/src/tokens.css";

declare const __REACT_USAGE__: Record<string, string>;

// These are real React adapter examples. The build extracts the same bodies for the code panel.
const demos = {
  KitButton: () => {
    const [saved, setSaved] = useState(false);
    return <k.KitButton look="solid" onClick={() => setSaved(true)}>{saved ? "Saved" : "Save changes"}</k.KitButton>;
  },
  KitLink: () => <k.KitLink href="#usage">Open workspace</k.KitLink>,
  Accordion: () => <k.Accordion data-frame="wide" single items={[
    { id: "overview", title: "Overview", body: "Workspace settings.", open: true },
    { id: "activity", title: "Activity", body: "Recent activity." },
  ]}/>,
  Card: () => <k.Card data-frame="wide" eyebrow="WORKSPACE" title="Design review" hint="Updated just now.">Feedback and next steps.</k.Card>,
  CardHeader: () => <k.CardHeader eyebrow="WORKSPACE" title="Design review" hint="Updated just now."/>,
  Fold: () => <k.Fold data-frame="wide" title="Overview" open>Workspace settings.</k.Fold>,
  FoldCard: () => <k.FoldCard data-frame="wide" title="Overview" open>Workspace settings.</k.FoldCard>,
  Each: () => <k.Rows data-frame="wide" label="Projects"><k.Each of={["Atlas", "Beacon", "Cedar"]} by={name => name}>{name => <k.Row title={name}/>}</k.Each></k.Rows>,
  Alert: () => <k.Alert data-frame="wide" title="Workspace updated">Changes are ready to review.</k.Alert>,
  Badge: () => <k.Badge tone="accent">In review</k.Badge>,
  DotMeter: () => <k.DotMeter data-frame="wide" label="Completion" value={62}/>,
  DotStrip: () => <k.DotStrip data-frame="wide" busy/>,
  Empty: () => <k.Empty title="No updates">Activity appears here.</k.Empty>,
  Kbd: () => <k.Kbd>⌘ K</k.Kbd>,
  Message: () => <k.Message>Changes saved.</k.Message>,
  Progress: () => <k.Progress data-frame="wide" label="Upload" value={62}/>,
  Skeleton: () => <k.Skeleton data-frame="wide" lines={3}/>,
  Spinner: () => <k.Spinner label="Loading"/>,
  Stat: () => <k.Stat label="Active projects" value="24"/>,
  StatusDot: () => <k.StatusDot status="online"/>,
  Loader: () => <k.Loader data-frame="wide" label="Loading" note="reading the workspace" value={64}/>,
  Wait: () => <k.Wait data-frame="wide" label="Loading updates"/>,
  HoverCard: () => <k.HoverCard label="Workspace" card={<><strong>Workspace</strong><p>Review your changes.</p></>}>
    <k.KitButton>Open preview</k.KitButton>
  </k.HoverCard>,
  Popover: () => <k.Popover label="Workspace" trigger={props => <k.KitButton {...props}>Open preview</k.KitButton>}>
    {close => <div data-frame="stack"><strong>Workspace</strong><p>Review your changes.</p><k.KitButton onClick={close}>Close</k.KitButton></div>}
  </k.Popover>,
  Tooltip: () => <k.Tooltip text="Review your changes."><k.KitButton>Open preview</k.KitButton></k.Tooltip>,
  Dialog: () => {
    const [open, setOpen] = useState(false);
    return <><k.KitButton onClick={() => setOpen(true)}>Open preview</k.KitButton>
      <k.Dialog open={open} onClose={() => setOpen(false)} title="Workspace" closeLabel="Close">
        <p>Review your changes.</p>
      </k.Dialog></>;
  },
  Sheet: () => {
    const [open, setOpen] = useState(false);
    return <><k.KitButton onClick={() => setOpen(true)}>Open preview</k.KitButton>
      <k.Sheet open={open} side="right" onClose={() => setOpen(false)} title="Workspace" closeLabel="Close">
        <p>Review your changes.</p>
      </k.Sheet></>;
  },
  AlertDialog: () => {
    const [open, setOpen] = useState(false);
    return <><k.KitButton onClick={() => setOpen(true)}>Open preview</k.KitButton>
      <k.AlertDialog open={open} title="Workspace" description="Review your changes." cancelLabel="Cancel" confirmLabel="Close"
        onClose={() => setOpen(false)} onConfirm={() => setOpen(false)}/></>;
  },
  Toast: () => {
    const [open, setOpen] = useState(false);
    return <div data-frame="stack"><k.KitButton onClick={() => setOpen(true)}>Show notification</k.KitButton>
      {open && <k.Toast title="Changes saved" closeLabel="Close" onClose={() => setOpen(false)}>Your workspace is up to date.</k.Toast>}
    </div>;
  },
  Toaster: () => <><k.KitButton onClick={() => k.toast("Changes saved", { text: "Your workspace is up to date." })}>Show notification</k.KitButton><k.Toaster/></>,
  Field: () => <k.Field label="Workspace"><input defaultValue="Studio"/></k.Field>,
  FormField: () => <k.FormField label="Workspace">{control => <input {...control} defaultValue="Studio"/>}</k.FormField>,
  InputGroup: () => <k.InputGroup icon="@"><input aria-label="Workspace" defaultValue="studio"/></k.InputGroup>,
  TextField: () => <k.TextField label="Workspace" defaultValue="Studio"/>,
  TextAreaField: () => <k.TextAreaField label="Notes" rows={3} defaultValue="Review the next release."/>,
  SelectField: () => <k.SelectField label="Workspace" defaultValue="studio"><option value="studio">Studio</option><option value="labs">Labs</option><option value="archive">Archive</option></k.SelectField>,
  RangeSlider: () => {
    const [range, setRange] = useState<[number, number]>([20, 80]);
    return <k.RangeSlider data-frame="wide" label="Price" value={range} onValueChange={setRange} format={value => value + ' €'}/>;
  },
  TagsInput: () => {
    const [tags, setTags] = useState(['design', 'review']);
    return <div data-frame="stack"><k.TagsInput label="Tags" placeholder="Add a tag" value={tags} onValueChange={setTags}/></div>;
  },
  FileDrop: () => {
    const [names, setNames] = useState('');
    return <div data-frame="stack"><k.FileDrop label="Upload" multiple accept="image/*,.pdf" hint={names || 'Images and PDF'} onFiles={files => setNames(files.map(file => file.name).join(', '))}/></div>;
  },
  Tiles: () => { const [plan, setPlan] = useState('team'); return <k.Tiles label="Plan" data-frame="wide" value={plan} onChange={setPlan} options={[{ value: 'solo', eyebrow: 'One', label: 'Solo', hint: '€9 a month' }, { value: 'team', eyebrow: 'Up to ten', label: 'Team', hint: '€49 a month' }, { value: 'firm', eyebrow: 'No limit', label: 'Firm', hint: '€190 a month' }]}/>; },
  Stepper: () => {
    const [step, setStep] = useState('address');
    return <k.Stepper data-frame="wide" label="Order" steps={[{ id: 'cart', label: 'Cart' }, { id: 'address', label: 'Address' }, { id: 'pay', label: 'Payment' }]} current={step} onCurrentChange={setStep}/>;
  },
  NumberField: () => {
    const [value, setValue] = useState<number | null>(320), [unit, setUnit] = useState('px');
    return <div data-frame="stack"><k.NumberField label="Width" min={0} max={1200} steppers units={['px', '%', 'rem']} unit={unit} onUnitChange={setUnit} value={value} onValueChange={setValue}/></div>;
  },
  ColorField: () => {
    const [value, setValue] = useState('#7c6cf2');
    return <div data-frame="stack"><k.ColorField label="Accent" swatches={['#7c6cf2', '#2dd4bf', '#f59e0b']} value={value} onValueChange={setValue}/></div>;
  },
  Slider: () => {
    const [value, setValue] = useState(40);
    return <k.Slider data-frame="wide" label="Volume" min={0} max={100} value={value} onInput={setValue}/>;
  },
  CodeField: () => {
    const [value, setValue] = useState("");
    return <k.CodeField label="Verification code" length={6} value={value} onInput={setValue}/>;
  },
  Checkbox: () => {
    const [checked, setChecked] = useState(false);
    return <k.Checkbox checked={checked} onChange={setChecked}>Email updates</k.Checkbox>;
  },
  Switch: () => {
    const [checked, setChecked] = useState(true);
    return <k.Switch checked={checked} onChange={setChecked}>Email updates</k.Switch>;
  },
  RadioGroup: () => {
    const [value, setValue] = useState("overview");
    return <k.RadioGroup label="Workspace view" value={value} onChange={setValue}
      options={[{ value: "overview", label: "Overview" }, { value: "activity", label: "Activity" }]}/>;
  },
  Segments: () => {
    const [value, setValue] = useState("overview");
    return <k.Segments label="Workspace view" value={value} onChange={setValue}
      options={[{ value: "overview", label: "Overview" }, { value: "activity", label: "Activity" }]}/>;
  },
  Toggle: () => {
    const [pressed, setPressed] = useState(false);
    return <k.Toggle pressed={pressed} onChange={setPressed}>Pin workspace</k.Toggle>;
  },
  ToggleGroup: () => {
    const [value, setValue] = useState<string[]>(["overview"]);
    return <k.ToggleGroup label="Workspace view" value={value} onChange={setValue}
      options={[{ value: "overview", label: "Overview" }, { value: "activity", label: "Activity" }]}/>;
  },
  Select: () => {
    const [value, setValue] = useState("studio");
    return <k.Select label="Workspace" value={value} onValueChange={setValue}
      options={[{ value: "studio", label: "Studio" }, { value: "labs", label: "Labs" }, { value: "archive", label: "Archive" }]}/>;
  },
  Combobox: () => {
    const [value, setValue] = useState("studio");
    return <k.Combobox label="Workspace" value={value} onValueChange={setValue}
      options={[{ value: "studio", label: "Studio" }, { value: "labs", label: "Labs" }, { value: "archive", label: "Archive" }]}/>;
  },
  Command: () => {
    const [result, setResult] = useState("");
    return <><k.Command data-frame="wide" label="Actions" onSelect={item => setResult(item.label)}
      items={[{ value: "workspace", label: "Open workspace" }, { value: "activity", label: "View activity" }]}/>
      {result && <p role="status">Selected: {result}</p>}</>;
  },
  CommandDialog: () => {
    const [open, setOpen] = useState(false), [result, setResult] = useState("");
    return <><k.KitButton onClick={() => setOpen(true)}>Open preview</k.KitButton>
      <k.CommandDialog label="Actions" open={open} onClose={() => setOpen(false)} onSelect={item => setResult(item.label)}
        items={[{ value: "workspace", label: "Open workspace" }, { value: "activity", label: "View activity" }]}/>
      {result && <p role="status">Selected: {result}</p>}</>;
  },
  ActionMenu: () => {
    const [result, setResult] = useState("");
    return <><k.ActionMenu label="Actions"><k.MenuItem onSelect={() => setResult("Rename")}>Rename</k.MenuItem><k.MenuItem onSelect={() => setResult("Archive")}>Archive</k.MenuItem></k.ActionMenu>
      {result && <p role="status">{result}</p>}</>;
  },
  ContextMenu: () => {
    const [result, setResult] = useState("");
    return <><k.ContextMenu label="Actions" actions={[{ id: "rename", label: "Rename", onSelect: () => setResult("Rename") }, { id: "archive", label: "Archive", onSelect: () => setResult("Archive") }]}>
      <k.KitButton onKeyDown={event => {
        if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
          event.preventDefault();
          const rect = event.currentTarget.getBoundingClientRect();
          event.currentTarget.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, clientX: rect.left, clientY: rect.bottom }));
        }
      }}>Open context menu</k.KitButton>
    </k.ContextMenu>{result && <p role="status">{result}</p>}</>;
  },
  MenuCheck: () => {
    const [checked, setChecked] = useState(false);
    return <k.ActionMenu label="Actions"><k.MenuItem>Rename</k.MenuItem><k.MenuItem>Archive</k.MenuItem><k.MenuCheck checked={checked} onChange={setChecked}>Show details</k.MenuCheck></k.ActionMenu>;
  },
  MenuItem: () => {
    const [result, setResult] = useState("");
    return <><k.ActionMenu label="Actions"><k.MenuItem onSelect={() => setResult("Rename")}>Rename</k.MenuItem><k.MenuItem onSelect={() => setResult("Archive")}>Archive</k.MenuItem></k.ActionMenu>
      {result && <p role="status">{result}</p>}</>;
  },
  MenuGroup: () => {
    const [result, setResult] = useState("");
    return <><k.ActionMenu label="Actions"><k.MenuGroup label="Workspace"><k.MenuItem onSelect={() => setResult("Rename")}>Rename</k.MenuItem><k.MenuItem onSelect={() => setResult("Archive")}>Archive</k.MenuItem></k.MenuGroup></k.ActionMenu>
      {result && <p role="status">{result}</p>}</>;
  },
  MenuLabel: () => {
    const [result, setResult] = useState("");
    return <><k.ActionMenu label="Actions"><k.MenuLabel>Workspace</k.MenuLabel><k.MenuItem onSelect={() => setResult("Rename")}>Rename</k.MenuItem><k.MenuItem onSelect={() => setResult("Archive")}>Archive</k.MenuItem></k.ActionMenu>
      {result && <p role="status">{result}</p>}</>;
  },
  MenuLine: () => {
    const [result, setResult] = useState("");
    return <><k.ActionMenu label="Actions"><k.MenuItem onSelect={() => setResult("Rename")}>Rename</k.MenuItem><k.MenuLine/><k.MenuItem onSelect={() => setResult("Archive")}>Archive</k.MenuItem></k.ActionMenu>
      {result && <p role="status">{result}</p>}</>;
  },
  Menubar: () => {
    const [result, setResult] = useState("");
    return <><k.Menubar label="Workspace menu"><k.ActionMenu label="Actions"><k.MenuItem onSelect={() => setResult("Rename")}>Rename</k.MenuItem><k.MenuItem onSelect={() => setResult("Archive")}>Archive</k.MenuItem></k.ActionMenu></k.Menubar>
      {result && <p role="status">{result}</p>}</>;
  },
  SubMenu: () => {
    const [result, setResult] = useState("");
    return <><k.ActionMenu label="Actions"><k.MenuItem onSelect={() => setResult("Rename")}>Rename</k.MenuItem><k.MenuItem onSelect={() => setResult("Archive")}>Archive</k.MenuItem><k.SubMenu label="More"><k.MenuItem onSelect={() => setResult("Details shown")}>Show details</k.MenuItem></k.SubMenu></k.ActionMenu>
      {result && <p role="status">{result}</p>}</>;
  },
  Tabs: () => <k.Tabs data-frame="wide" defaultValue="overview"><k.TabsList aria-label="Workspace views"><k.TabsTrigger value="overview">Overview</k.TabsTrigger>
    <k.TabsTrigger value="activity">Activity</k.TabsTrigger></k.TabsList><k.TabsPanel value="overview">Workspace overview.</k.TabsPanel>
    <k.TabsPanel value="activity">Recent activity.</k.TabsPanel></k.Tabs>,
  TabsList: () => <k.Tabs data-frame="wide" defaultValue="overview"><k.TabsList aria-label="Workspace views"><k.TabsTrigger value="overview">Overview</k.TabsTrigger>
    <k.TabsTrigger value="activity">Activity</k.TabsTrigger></k.TabsList><k.TabsPanel value="overview">Workspace overview.</k.TabsPanel>
    <k.TabsPanel value="activity">Recent activity.</k.TabsPanel></k.Tabs>,
  TabsPanel: () => <k.Tabs data-frame="wide" defaultValue="overview"><k.TabsList aria-label="Workspace views"><k.TabsTrigger value="overview">Overview</k.TabsTrigger>
    <k.TabsTrigger value="activity">Activity</k.TabsTrigger></k.TabsList><k.TabsPanel value="overview">Workspace overview.</k.TabsPanel>
    <k.TabsPanel value="activity">Recent activity.</k.TabsPanel></k.Tabs>,
  TabsTrigger: () => <k.Tabs data-frame="wide" defaultValue="overview"><k.TabsList aria-label="Workspace views"><k.TabsTrigger value="overview">Overview</k.TabsTrigger>
    <k.TabsTrigger value="activity">Activity</k.TabsTrigger></k.TabsList><k.TabsPanel value="overview">Workspace overview.</k.TabsPanel>
    <k.TabsPanel value="activity">Recent activity.</k.TabsPanel></k.Tabs>,
  Breadcrumb: () => <k.Breadcrumb items={[{ label: "Home", href: "#" }, { label: "Workspace", href: "#" }, { label: "Overview" }]}/>,
  NavGroup: () => <k.NavMenu label="Workspace navigation"><k.NavGroup title="Workspace"><k.NavItem active>Overview</k.NavItem><k.NavItem>Activity</k.NavItem><k.NavItem>Inbox</k.NavItem></k.NavGroup></k.NavMenu>,
  NavItem: () => <k.NavMenu label="Workspace navigation"><k.NavItem active>Overview</k.NavItem><k.NavItem>Activity</k.NavItem><k.NavItem>Inbox</k.NavItem></k.NavMenu>,
  NavMenu: () => <k.NavMenu label="Workspace navigation"><k.NavItem active>Overview</k.NavItem><k.NavItem>Activity</k.NavItem><k.NavItem>Inbox</k.NavItem></k.NavMenu>,
  Pagination: () => {
    const [page, setPage] = useState(2);
    return <k.Pagination page={page} pages={8} onChange={setPage}/>;
  },
  Sidebar: () => <k.Sidebar label="Workspace navigation" header="Workspace" narrow="(max-width:0px)">
    <k.NavGroup title="Workspace"><k.NavItem active>Overview</k.NavItem><k.NavItem>Activity</k.NavItem><k.NavItem>Inbox</k.NavItem></k.NavGroup>
  </k.Sidebar>,
  Calendar: () => {
    const [value, setValue] = useState("2026-01-15");
    return <k.Calendar label="Calendar" lang="en-GB" value={value} onValueChange={setValue}/>;
  },
  DatePicker: () => {
    const [value, setValue] = useState("2026-01-15");
    return <k.DatePicker label="Date" lang="en-GB" value={value} onValueChange={setValue}/>;
  },
  AspectRatio: () => <k.AspectRatio data-frame="wide" ratio={16 / 9} data-demo-art="">16:9</k.AspectRatio>,
  ButtonGroup: () => {
    const [chosen, setChosen] = useState("Overview");
    return <k.ButtonGroup label="Workspace view">{["Overview", "Activity"].map(name =>
      <k.KitButton key={name} aria-pressed={name === chosen} look={name === chosen ? "solid" : "quiet"} onClick={() => setChosen(name)}>{name}</k.KitButton>)}</k.ButtonGroup>;
  },
  Carousel: () => <k.Carousel data-frame="wide" label="Highlights">
    {["Overview", "Activity", "Inbox"].map(title => <k.AspectRatio key={title} ratio={1} data-demo-art="">{title}</k.AspectRatio>)}
  </k.Carousel>,
  Prose: () => <k.Prose><h3>Workspace notes</h3><p>A short note for the team.</p></k.Prose>,
  ScrollArea: () => <k.ScrollArea data-frame="wide" label="Recent activity" style={{ height: "180px" }}><k.Rows>
    {Array.from({ length: 12 }, (_, index) => <k.Row key={index} title={"Item " + (index + 1)}/>)}</k.Rows></k.ScrollArea>,
  Separator: () => <k.Separator data-frame="wide"/>,
  Split: () => <k.Split data-frame="wide" label="Pane width" value={40}
    first={<div data-demo-art="">Overview</div>} second={<div data-demo-art="">Activity</div>}/>,
  Fact: () => <k.Facts data-frame="wide"><k.Fact label="Workspace" value="Studio"/></k.Facts>,
  Facts: () => <k.Facts data-frame="wide"><k.Fact label="Workspace" value="Studio"/></k.Facts>,
  Row: () => <k.Rows data-frame="wide"><k.Row title="Design review" note="Ready to review."/></k.Rows>,
  Rows: () => <k.Rows data-frame="wide" label="Workspaces"><k.Row title="Design review" note="Ready to review."/></k.Rows>,
  Table: () => <k.Table data-frame="wide" label="Projects" head={<tr><th>Project</th><th>Status</th></tr>}>
    <tr><th scope="row">Atlas</th><td>Ready</td></tr><tr><th scope="row">Beacon</th><td>In review</td></tr><tr><th scope="row">Cedar</th><td>Draft</td></tr>
  </k.Table>,
  DataTable: () => {
    const rows = [{ id: "atlas", name: "Atlas", status: "Ready" }, { id: "beacon", name: "Beacon", status: "In review" }, { id: "cedar", name: "Cedar", status: "Draft" }];
    return <k.DataTable data-frame="wide" label="Projects" rows={rows} by={row => row.id} columns={[
      { id: "name", head: "Project", cell: row => row.name, sort: row => row.name },
      { id: "status", head: "Status", cell: row => row.status, sort: row => row.status },
    ]}/>;
  },
  Tree: () => <div data-frame="wide"><k.Tree label="Layers" defaultExpanded={['page']} items={[{ id: 'page', label: 'Page', children: [{ id: 'header', label: 'Header', children: [{ id: 'logo', label: 'Logo' }] }, { id: 'hero', label: 'Hero' }, { id: 'footer', label: 'Footer' }] }]}/></div>,
  VirtualList: () => {
    const rows = Array.from({ length: 80 }, (_, index) => index + 1);
    return <k.VirtualList data-frame="wide" label="Items" of={rows} by={item => item} size={36} height="180px">{item => <li>{"Item " + item}</li>}</k.VirtualList>;
  },
  Notifications: () => {
    return <k.Notifications label="Notifications" items={[{ id: "review", title: "Design review", note: "Ready to review.", unread: true }]} empty="No updates"/>;
  },
  Attachment: () => <k.Attachment name="workspace.json" note="2 KB"/>,
  Bubble: () => <k.Bubble from="plain" author="Atlas" data-frame="wide">Your workspace is ready.</k.Bubble>,
  ChatInput: () => {
    const [text, setText] = useState(""), [sent, setSent] = useState("");
    return <><k.ChatInput label="Compose" placeholder="Write a message…" value={text} onInput={setText} onSend={message => { setSent(message); setText(""); }}/>
      {sent && <p role="status">Local message: {sent}</p>}</>;
  },
  ChatLog: () => <k.ChatLog label="Conversation" data-frame="wide"><k.Bubble from="plain" author="Atlas">Your workspace is ready.</k.Bubble></k.ChatLog>,
  CodeBlock: () => <k.CodeBlock data-frame="wide" title="workspace.ts" text={'const workspace = "Studio";'}/>,
  Trace: () => <k.Trace data-frame="wide" title="Prepare workspace" open steps={[{ id: 'read', kind: 'tool', title: 'Read settings', status: 'done', startedAt: 0, endedAt: 120, output: 'theme: dark' }]}/>,
  TraceStep: () => <k.Trace data-frame="wide" title="Prepare workspace" state="done" open><k.TraceStep title="Read settings" state="done" note="120 ms"/></k.Trace>,
  Questionnaire: () => {
    const [name, setName] = useState("");
    return <div data-frame="wide"><k.Questionnaire questions={[{ id: "workspace", title: "Workspace name", own: "Workspace name" }]}
      onDone={answers => setName(answers["workspace"]?.own ?? "")}/>
      {name && <output>{name}</output>}
    </div>;
  },
  Sticker: () => <k.Sticker movable motion="stick" turn={-6} style={{ fontSize: "1.4rem" }}>No fees</k.Sticker>,
  Stamp: () => <k.Stamp text="APPROVED · APPROVED · " center="OK" motion="stick" turn={-12}/>,
  Marker: () => <p style={{ fontSize: "1.4rem" }}>Open an account <k.Marker motion>in three minutes</k.Marker>.</p>,
  Marquee: () => <k.Marquee label="Exchange rates" data-frame="wide"><span>EUR 4.31</span><span>USD 3.94</span><span>GBP 5.02</span><span>CHF 4.58</span></k.Marquee>,
  Track: () => <div data-frame="stack"><k.Track label="Map of the route" closed points={[[8, 2], [15, 20], [36, 38], [50, 60], [46, 82], [52, 90], [58, 82], [56, 58], [62, 28], [72, 22], [80, 32], [80, 78], [70, 96], [52, 98], [20, 44]]} style={{ height: '12rem' }}/></div>,
  Fan: () => <k.Fan data-frame="wide">{[["Atlas", "Ready"], ["Beacon", "In review"], ["Cedar", "Draft"]].map(([name, status]) => <k.Card key={name} title={name}>{status}</k.Card>)}</k.Fan>,
  Avatar: () => <k.Avatar name="Alex Morgan"/>,
  Coin: () => <k.Coin symbol="BTC"/>,
  LineChart: () => <k.LineChart data-frame="wide" label="Portfolio trend" format={String}
    points={[12, 18, 14, 24, 20, 28].map((value, index) => ({ value, time: Date.UTC(2026, 0, 5 + index) }))}/>,
  BarChart: () => <k.BarChart data-frame="wide" label="Requests by day" bars={[12, 18, 14, 24, 20, 28].map((value, index) => ({
    label: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][index]!, value,
  }))}/>,
  Sparkline: () => <k.Sparkline label="Trend" values={[12, 18, 14, 24, 20, 28]}/>,
  RingDial: () => <k.RingDial label="Allocation" shares={[
    { label: "Design", value: 60, color: "#a899f5" }, { label: "Build", value: 25, color: "#8cc4b7" }, { label: "Review", value: 15, color: "#e2bb8a" },
  ]}>100%</k.RingDial>,
  RankedTable: () => {
    const rows = [{ id: "atlas", name: "Atlas", status: "Ready" }, { id: "beacon", name: "Beacon", status: "In review" }, { id: "cedar", name: "Cedar", status: "Draft" }];
    return <k.RankedTable data-frame="wide" of={rows} by={row => row.id} label="Projects" head={<tr><th>Project</th><th>Status</th></tr>}>
      {row => <tr><th scope="row">{row.name}</th><td>{row.status}</td></tr>}
    </k.RankedTable>;
  },
};

const icons = {
  ChevronIcon:k.ChevronIcon, CloseIcon:k.CloseIcon, SendIcon:k.SendIcon, DownIcon:k.DownIcon,
  StarIcon:k.StarIcon, AlertIcon:k.AlertIcon, PlusIcon:k.PlusIcon, CheckIcon:k.CheckIcon,
  RefreshIcon:k.RefreshIcon, SearchIcon:k.SearchIcon, InboxIcon:k.InboxIcon, SlidersIcon:k.SlidersIcon,
  CopyIcon:k.CopyIcon, BackIcon:k.BackIcon, NextIcon:k.NextIcon, CalendarIcon:k.CalendarIcon, MenuIcon:k.MenuIcon, MoreIcon:k.MoreIcon,
};
export const coverage = Object.freeze([...Object.keys(demos), ...Object.keys(icons)].sort());

export function mountPreview(host: HTMLElement, name: string) {
  const Demo = demos[name as keyof typeof demos];
  const Icon = icons[name as keyof typeof icons];
  if (!Object.hasOwn(demos, name) && !Object.hasOwn(icons, name)) throw new Error("Missing React preview: " + name);
  const root = createRoot(host);
  flushSync(() => root.render(Demo ? <Demo/> : <div role="img" aria-label={name.replace(/Icon$/, "")} data-demo-icon=""><Icon width={24} height={24}/></div>));
  return () => { root.unmount(); if (name === "Toaster") k.toast.close(); };
}

export function usage(name: string) {
  return __REACT_USAGE__[name] ?? "";
}
