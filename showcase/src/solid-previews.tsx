import { For, Show, createSignal, onMount, type JSX } from 'solid-js';
import { render } from 'solid-js/web';
import * as K from '../upstream/src/index';
import '../upstream/src/tokens.css';
declare const __SOLID_USAGE__: Record<string, string>;

const choices = [{ value: 'overview', label: 'Overview' }, { value: 'activity', label: 'Activity' }];
const regions = [{ value: 'studio', label: 'Studio' }, { value: 'labs', label: 'Labs' }, { value: 'archive', label: 'Archive' }];
const commands = [{ value: 'workspace', label: 'Open workspace' }, { value: 'activity', label: 'View activity' }];
const records = [
  { id: 'atlas', name: 'Atlas', status: 'Ready' },
  { id: 'beacon', name: 'Beacon', status: 'In review' },
  { id: 'cedar', name: 'Cedar', status: 'Draft' },
];
const columns: K.Column<(typeof records)[number]>[] = [
  { id: 'name', head: 'Project', cell: row => row().name, sort: row => row.name },
  { id: 'status', head: 'Status', cell: row => row().status, sort: row => row.status },
];
const trend = [12, 18, 14, 24, 20, 28];
const points = trend.map((value, i) => ({ time: Date.UTC(2026, 0, i + 5), value }));
const bars = trend.map((value, i) => ({ label: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][i]!, value }));
const shares = [{ label: 'Design', value: 60, color: '#a899f5' }, { label: 'Build', value: 25, color: '#8cc4b7' }, { label: 'Review', value: 15, color: '#e2bb8a' }];
const people = Array.from({ length: 80 }, (_, i) => 'Item ' + (i + 1));
const notices = [{ id: 'review', title: 'Design review', note: 'Ready to review.', unread: true }];
const questions = [{ id: 'workspace', title: 'Workspace name', own: 'Workspace name' }];
const ExampleTabs = () => <K.Tabs defaultValue="overview" data-frame="wide">
  <K.TabsList aria-label="Workspace views"><K.TabsTrigger value="overview">Overview</K.TabsTrigger><K.TabsTrigger value="activity">Activity</K.TabsTrigger></K.TabsList>
  <K.TabsPanel value="overview">Workspace overview.</K.TabsPanel>
  <K.TabsPanel value="activity">Recent activity.</K.TabsPanel>
</K.Tabs>;

const views: Record<string, () => JSX.Element> = {
  KitButton: () => <K.KitButton look="solid">Save changes</K.KitButton>,
  KitLink: () => <K.KitLink href="#usage">Open workspace</K.KitLink>,
  Card: () => <K.Card data-frame="wide" eyebrow="WORKSPACE" title="Design review" hint="Updated just now.">Feedback and next steps.</K.Card>,
  CardHeader: () => <K.CardHeader eyebrow="WORKSPACE" title="Design review" hint="Updated just now."/>,
  Accordion: () => <K.Accordion data-frame="wide" single items={[{ id: 'overview', title: 'Overview', body: 'Workspace settings.', open: true }, { id: 'activity', title: 'Activity', body: 'Recent activity.' }]}/>,
  Fold: () => <K.Fold data-frame="wide" title="Overview" open>Workspace settings.</K.Fold>,
  FoldCard: () => <K.FoldCard data-frame="wide" title="Overview" open>Workspace settings.</K.FoldCard>,
  Each: () => <K.Rows label="Projects" data-frame="wide"><K.Each of={records} by={row => row.id}>{row => <K.Row title={row().name}/>}</K.Each></K.Rows>,
  Alert: () => <K.Alert data-frame="wide" title="Workspace updated">Changes are ready to review.</K.Alert>,
  Badge: () => <K.Badge tone="accent">In review</K.Badge>,
  DotMeter: () => <K.DotMeter data-frame="wide" label="Completion" value={62}/>,
  DotStrip: () => <K.DotStrip data-frame="wide" busy/>,
  Empty: () => <K.Empty title="No updates">Activity appears here.</K.Empty>,
  Kbd: () => <K.Kbd>⌘ K</K.Kbd>,
  Message: () => <K.Message>Changes saved.</K.Message>,
  Progress: () => <K.Progress data-frame="wide" label="Upload" value={62}/>,
  Skeleton: () => <K.Skeleton data-frame="wide" lines={3}/>,
  Spinner: () => <K.Spinner label="Loading"/>,
  Stat: () => <K.Stat label="Active projects" value="24"/>,
  StatusDot: () => <K.StatusDot status="online"/>,
  Loader: () => <K.Loader data-frame="wide" label="Loading" note="reading the workspace" value={64}/>,
  Wait: () => <K.Wait data-frame="wide" label="Loading updates"/>,
  HoverCard: () => <K.HoverCard label="Workspace" card={<><strong>Workspace</strong><p>Review your changes.</p></>}><K.KitButton>Open preview</K.KitButton></K.HoverCard>,
  Popover: () => <K.Popover label="Workspace" trigger={props => <K.KitButton {...props}>Open preview</K.KitButton>}>{close => <div data-frame="stack"><strong>Workspace</strong><p>Review your changes.</p><K.KitButton onClick={close}>Close</K.KitButton></div>}</K.Popover>,
  Tooltip: () => <K.Tooltip text="Review your changes."><K.KitButton>Open preview</K.KitButton></K.Tooltip>,
  Dialog: () => { const [open, setOpen] = createSignal(false); return <><K.KitButton onClick={() => setOpen(true)}>Open preview</K.KitButton><K.Dialog open={open()} title="Workspace" closeLabel="Close" onClose={() => setOpen(false)}><p>Review your changes.</p></K.Dialog></>; },
  AlertDialog: () => { const [open, setOpen] = createSignal(false); return <><K.KitButton onClick={() => setOpen(true)}>Open preview</K.KitButton><K.AlertDialog open={open()} title="Workspace" description="Review your changes." cancelLabel="Cancel" confirmLabel="Close" onClose={() => setOpen(false)} onConfirm={() => setOpen(false)}/></>; },
  Sheet: () => { const [open, setOpen] = createSignal(false); return <><K.KitButton onClick={() => setOpen(true)}>Open preview</K.KitButton><K.Sheet side="right" open={open()} title="Workspace" closeLabel="Close" onClose={() => setOpen(false)}><p>Review your changes.</p></K.Sheet></>; },
  Toast: () => { const [visible, setVisible] = createSignal(false); return <div data-frame="stack"><K.KitButton onClick={() => setVisible(true)}>Show notification</K.KitButton><Show when={visible()}><K.Toast title="Changes saved" closeLabel="Close" onClose={() => setVisible(false)}>Your workspace is up to date.</K.Toast></Show></div>; },
  Toaster: () => <><K.KitButton onClick={() => K.toast('Changes saved', { text: 'Your workspace is up to date.' })}>Show notification</K.KitButton><K.Toaster/></>,
  toast: () => <><K.KitButton onClick={() => K.toast('Changes saved', { text: 'Your workspace is up to date.' })}>Show notification</K.KitButton><K.Toaster/></>,
  CodeField: () => { const [code, setCode] = createSignal(''); return <K.CodeField label="Verification code" length={6} value={code()} onInput={setCode}/>; },
  Field: () => <K.Field label="Workspace"><input value="Studio"/></K.Field>,
  FormField: () => <K.FormField label="Workspace">{attrs => <input {...attrs} value="Studio"/>}</K.FormField>,
  InputGroup: () => <K.InputGroup icon="@"><input aria-label="Workspace" value="studio"/></K.InputGroup>,
  SelectField: () => <K.SelectField label="Workspace" value="studio"><For each={regions}>{option => <option value={option.value}>{option.label}</option>}</For></K.SelectField>,
  Slider: () => { const [value, setValue] = createSignal(40); return <K.Slider data-frame="wide" label="Volume" min={0} max={100} value={value()} onInput={setValue}/>; },
  RangeSlider: () => { const [range, setRange] = createSignal<[number, number]>([20, 80]); return <K.RangeSlider data-frame="wide" label="Price" value={range()} onValueChange={setRange} format={value => value + ' €'}/>; },
  TagsInput: () => { const [tags, setTags] = createSignal(['design', 'review']); return <div data-frame="stack"><K.TagsInput label="Tags" placeholder="Add a tag" value={tags()} onValueChange={setTags}/></div>; },
  FileDrop: () => { const [names, setNames] = createSignal(''); return <div data-frame="stack"><K.FileDrop label="Upload" multiple accept="image/*,.pdf" hint={names() || 'Images and PDF'} onFiles={files => setNames(files.map(file => file.name).join(', '))}/></div>; },
  Tiles: () => { const [plan, setPlan] = createSignal('team'); return <K.Tiles label="Plan" data-frame="wide" value={plan()} onChange={setPlan} options={[{ value: 'solo', eyebrow: 'One', label: 'Solo', hint: '€9 a month' }, { value: 'team', eyebrow: 'Up to ten', label: 'Team', hint: '€49 a month' }, { value: 'firm', eyebrow: 'No limit', label: 'Firm', hint: '€190 a month' }]}/>; },
  Stepper: () => { const [step, setStep] = createSignal('address'); return <K.Stepper data-frame="wide" label="Order" steps={[{ id: 'cart', label: 'Cart' }, { id: 'address', label: 'Address' }, { id: 'pay', label: 'Payment' }]} current={step()} onCurrentChange={setStep}/>; },
  NumberField: () => { const [value, setValue] = createSignal<number | null>(320), [unit, setUnit] = createSignal('px'); return <div data-frame="stack"><K.NumberField label="Width" min={0} max={1200} steppers units={['px', '%', 'rem']} unit={unit()} onUnitChange={setUnit} value={value()} onValueChange={setValue}/></div>; },
  ColorField: () => { const [value, setValue] = createSignal('#7c6cf2'); return <div data-frame="stack"><K.ColorField label="Accent" swatches={['#7c6cf2', '#2dd4bf', '#f59e0b']} value={value()} onValueChange={setValue}/></div>; },
  TextAreaField: () => <K.TextAreaField label="Notes" rows={3} value="Review the next release."/>,
  TextField: () => <K.TextField label="Workspace" value="Studio"/>,
  Checkbox: () => { const [checked, setChecked] = createSignal(false); return <K.Checkbox checked={checked()} onChange={setChecked}>Email updates</K.Checkbox>; },
  RadioGroup: () => { const [value, setValue] = createSignal('overview'); return <K.RadioGroup label="Workspace view" options={choices} value={value()} onChange={setValue}/>; },
  Segments: () => { const [value, setValue] = createSignal('overview'); return <K.Segments label="Workspace view" options={choices} value={value()} onChange={setValue}/>; },
  Switch: () => { const [checked, setChecked] = createSignal(true); return <K.Switch checked={checked()} onChange={setChecked}>Email updates</K.Switch>; },
  Toggle: () => { const [pressed, setPressed] = createSignal(false); return <K.Toggle pressed={pressed()} onChange={setPressed}>Pin workspace</K.Toggle>; },
  ToggleGroup: () => { const [value, setValue] = createSignal<string[]>(['overview']); return <K.ToggleGroup label="Workspace view" options={choices} value={value()} onChange={setValue}/>; },
  Combobox: () => { const [value, setValue] = createSignal<string | null>('studio'); return <K.Combobox label="Workspace" options={regions} value={value()} onValueChange={setValue}/>; },
  Select: () => { const [value, setValue] = createSignal<string | null>('studio'); return <K.Select label="Workspace" options={regions} value={value()} onValueChange={setValue}/>; },
  Command: () => <K.Command data-frame="wide" label="Actions" items={commands}/>,
  CommandDialog: () => { const [open, setOpen] = createSignal(false); return <><K.KitButton onClick={() => setOpen(true)}>Open preview</K.KitButton><K.CommandDialog open={open()} label="Actions" items={commands} onClose={() => setOpen(false)}/></>; },
  ActionMenu: () => <K.ActionMenu label="Actions" actions={[{ id: 'rename', label: 'Rename' }, { id: 'archive', label: 'Archive' }]}/>,
  ContextMenu: () => <K.ContextMenu label="Actions" actions={[{ id: 'rename', label: 'Rename' }, { id: 'archive', label: 'Archive' }]}><K.KitButton>Open context menu</K.KitButton></K.ContextMenu>,
  MenuCheck: () => { const [checked, setChecked] = createSignal(false); return <K.ActionMenu label="Actions"><K.MenuItem>Rename</K.MenuItem><K.MenuItem>Archive</K.MenuItem><K.MenuCheck checked={checked()} onChange={setChecked}>Show details</K.MenuCheck></K.ActionMenu>; },
  MenuItem: () => <K.ActionMenu label="Actions"><K.MenuItem>Rename</K.MenuItem><K.MenuItem>Archive</K.MenuItem></K.ActionMenu>,
  MenuGroup: () => <K.ActionMenu label="Actions"><K.MenuGroup label="Workspace"><K.MenuItem>Rename</K.MenuItem><K.MenuItem>Archive</K.MenuItem></K.MenuGroup></K.ActionMenu>,
  MenuLabel: () => <K.ActionMenu label="Actions"><K.MenuLabel>Workspace</K.MenuLabel><K.MenuItem>Rename</K.MenuItem><K.MenuItem>Archive</K.MenuItem></K.ActionMenu>,
  MenuLine: () => <K.ActionMenu label="Actions"><K.MenuItem>Rename</K.MenuItem><K.MenuLine/><K.MenuItem>Archive</K.MenuItem></K.ActionMenu>,
  Menubar: () => <K.Menubar label="Workspace menu"><K.ActionMenu label="Actions"><K.MenuItem>Rename</K.MenuItem><K.MenuItem>Archive</K.MenuItem></K.ActionMenu></K.Menubar>,
  SubMenu: () => <K.ActionMenu label="Actions"><K.MenuItem>Rename</K.MenuItem><K.MenuItem>Archive</K.MenuItem><K.SubMenu label="More"><K.MenuItem>Show details</K.MenuItem></K.SubMenu></K.ActionMenu>,
  Tabs: ExampleTabs,
  TabsList: ExampleTabs,
  TabsPanel: ExampleTabs,
  TabsTrigger: ExampleTabs,
  Breadcrumb: () => <K.Breadcrumb items={[{ label: 'Home', href: '#' }, { label: 'Workspace', href: '#' }, { label: 'Overview' }]}/>,
  NavGroup: () => <K.NavMenu label="Workspace navigation"><K.NavGroup title="Workspace"><K.NavItem active>Overview</K.NavItem><K.NavItem>Activity</K.NavItem><K.NavItem>Inbox</K.NavItem></K.NavGroup></K.NavMenu>,
  NavItem: () => <K.NavMenu label="Workspace navigation"><K.NavItem active>Overview</K.NavItem><K.NavItem>Activity</K.NavItem><K.NavItem>Inbox</K.NavItem></K.NavMenu>,
  NavMenu: () => <K.NavMenu label="Workspace navigation"><K.NavItem active>Overview</K.NavItem><K.NavItem>Activity</K.NavItem><K.NavItem>Inbox</K.NavItem></K.NavMenu>,
  Pagination: () => { const [page, setPage] = createSignal(2); return <K.Pagination page={page()} pages={8} onChange={setPage}/>; },
  Sidebar: () => <K.Sidebar label="Workspace navigation" header="Workspace" narrow="(max-width:0px)"><K.NavGroup title="Workspace"><K.NavItem active>Overview</K.NavItem><K.NavItem>Activity</K.NavItem><K.NavItem>Inbox</K.NavItem></K.NavGroup></K.Sidebar>,
  createMedia: () => { const narrow = K.createMedia('(max-width: 760px)'); return <output class="kit-example-pane">{narrow() ? 'Narrow viewport' : 'Wide viewport'}</output>; },
  Calendar: () => { const [day, setDay] = createSignal('2026-01-15'); return <K.Calendar label="Calendar" value={day()} onValueChange={setDay} lang="en-GB"/>; },
  DatePicker: () => { const [day, setDay] = createSignal('2026-01-15'); return <K.DatePicker label="Date" value={day()} onValueChange={setDay} lang="en-GB"/>; },
  today: () => <output class="kit-example-pane">Local date: {K.today()}</output>,
  AspectRatio: () => <K.AspectRatio ratio={16 / 9} data-demo-art data-frame="wide">16:9</K.AspectRatio>,
  ButtonGroup: () => { const [selected, setSelected] = createSignal('Overview'); return <K.ButtonGroup label="Workspace view"><For each={['Overview', 'Activity']}>{name => <K.KitButton aria-pressed={name === selected()} look={name === selected() ? 'solid' : 'quiet'} onClick={() => setSelected(name)}>{name}</K.KitButton>}</For></K.ButtonGroup>; },
  Carousel: () => <K.Carousel label="Highlights" data-frame="wide"><For each={['Overview', 'Activity', 'Inbox']}>{title => <K.AspectRatio ratio={1} data-demo-art>{title}</K.AspectRatio>}</For></K.Carousel>,
  Prose: () => <K.Prose><h3>Workspace notes</h3><p>A short note for the team.</p></K.Prose>,
  ScrollArea: () => <K.ScrollArea label="Recent activity" data-frame="wide" style={{ height: '180px' }}><K.Rows><For each={people.slice(0, 12)}>{name => <K.Row title={name}/>}</For></K.Rows></K.ScrollArea>,
  Separator: () => <K.Separator data-frame="wide"/>,
  Split: () => <K.Split label="Pane width" data-frame="wide" value={40} first={<div data-demo-art>Overview</div>} second={<div data-demo-art>Activity</div>}/>,
  Fact: () => <K.Facts data-frame="wide"><K.Fact label="Workspace" value="Studio"/></K.Facts>,
  Facts: () => <K.Facts data-frame="wide"><K.Fact label="Workspace" value="Studio"/></K.Facts>,
  Row: () => <K.Rows data-frame="wide"><K.Row title="Design review" note="Ready to review."/></K.Rows>,
  Rows: () => <K.Rows label="Workspaces" data-frame="wide"><K.Row title="Design review" note="Ready to review."/></K.Rows>,
  Table: () => <K.Table label="Projects" data-frame="wide" head={<tr><th>Project</th><th>Status</th></tr>}><For each={records}>{row => <tr><th>{row.name}</th><td>{row.status}</td></tr>}</For></K.Table>,
  DataTable: () => <K.DataTable label="Projects" data-frame="wide" rows={records} by={row => row.id} columns={columns}/>,
  Tree: () => <div data-frame="wide"><K.Tree label="Layers" defaultExpanded={['page']} items={[{ id: 'page', label: 'Page', children: [{ id: 'header', label: 'Header', children: [{ id: 'logo', label: 'Logo' }] }, { id: 'hero', label: 'Hero' }, { id: 'footer', label: 'Footer' }] }]}/></div>,
  VirtualList: () => <K.VirtualList label="Items" data-frame="wide" of={people} by={person => person} size={36} height="180px">{person => <li>{person()}</li>}</K.VirtualList>,
  createWindow: () => { const win = K.createWindow(() => 80, () => 36, 4); let box!: HTMLDivElement; onMount(() => win.watch(box)); return <div data-frame="stack"><div ref={box} tabindex="0" aria-label="Scroll window" style={{ height: '120px', overflow: 'auto' }}><div style={{ height: '2880px' }}>Scroll to inspect the mounted range</div></div><output>Range: {win.range().join('–')}</output></div>; },
  Notifications: () => <K.Notifications label="Notifications" items={notices} empty="No updates"/>,
  Attachment: () => <K.Attachment name="workspace.json" note="2 KB"/>,
  Bubble: () => <K.Bubble from="plain" author="Atlas" data-frame="wide">Your workspace is ready.</K.Bubble>,
  ChatInput: () => { const [message, setMessage] = createSignal(''); const [sent, setSent] = createSignal(''); return <><K.ChatInput label="Compose" value={message()} onInput={setMessage} placeholder="Write a message…" onSend={text => { setSent(text); setMessage(''); }}/><Show when={sent()}><p role="status" aria-live="polite">Local message: {sent()}</p></Show></>; },
  ChatLog: () => <K.ChatLog label="Conversation" data-frame="wide"><K.Bubble from="plain" author="Atlas">Your workspace is ready.</K.Bubble></K.ChatLog>,
  CodeBlock: () => <K.CodeBlock data-frame="wide" title="workspace.ts" text={'const workspace = "Studio";'}/>,
  Trace: () => <K.Trace data-frame="wide" title="Prepare workspace" open steps={[{ id: 'read', kind: 'tool', title: 'Read settings', status: 'done', startedAt: 0, endedAt: 120, output: 'theme: dark' }]}/>,
  TraceStep: () => <K.Trace data-frame="wide" title="Prepare workspace" state="done" open><K.TraceStep title="Read settings" state="done" note="120 ms"/></K.Trace>,
  Questionnaire: () => { const [name, setName] = createSignal(''); return <div data-frame="wide"><K.Questionnaire questions={questions} onDone={answers => setName(answers['workspace']?.own ?? '')}/><Show when={name()}><output>{name()}</output></Show></div>; },
  Sticker: () => <K.Sticker movable motion="stick" turn={-6} style={{ 'font-size': '1.4rem' }}>No fees</K.Sticker>,
  Stamp: () => <K.Stamp text="APPROVED · APPROVED · " center="OK" motion="stick" turn={-12}/>,
  Marker: () => <p style={{ 'font-size': '1.4rem' }}>Open an account <K.Marker motion>in three minutes</K.Marker>.</p>,
  Marquee: () => <K.Marquee label="Exchange rates" data-frame="wide"><span>EUR 4.31</span><span>USD 3.94</span><span>GBP 5.02</span><span>CHF 4.58</span></K.Marquee>,
  Track: () => <div data-frame="stack"><K.Track label="Map of the route" closed points={[[8, 2], [15, 20], [36, 38], [50, 60], [46, 82], [52, 90], [58, 82], [56, 58], [62, 28], [72, 22], [80, 32], [80, 78], [70, 96], [52, 98], [20, 44]]} style={{ height: '12rem' }}/></div>,
  Fan: () => <K.Fan data-frame="wide"><For each={records}>{row => <K.Card title={row.name}>{row.status}</K.Card>}</For></K.Fan>,
  Avatar: () => <K.Avatar name="Alex Morgan"/>,
  Coin: () => <K.Coin symbol="BTC"/>,
  coinMarks: () => <output data-frame="wide" style={{ 'overflow-wrap': 'anywhere' }}>{[...K.coinMarks].sort().join(', ')}</output>,
  LineChart: () => <K.LineChart points={points} format={String} label="Portfolio trend" data-frame="wide"/>,
  BarChart: () => <K.BarChart label="Requests by day" bars={bars} data-frame="wide"/>,
  Sparkline: () => <K.Sparkline label="Trend" values={trend}/>,
  RingDial: () => <K.RingDial label="Allocation" shares={shares}>100%</K.RingDial>,
  RankedTable: () => <K.RankedTable label="Projects" data-frame="wide" of={records} by={row => row.id} head={<tr><th>Project</th><th>Status</th></tr>}>{row => <tr><th>{row().name}</th><td>{row().status}</td></tr>}</K.RankedTable>,
  sortRows: () => <output>{K.sortRows(records, row => row.name, true).map(row => row.name).join(' → ')}</output>,
};

for (const name of Object.keys(K).filter(name => name.endsWith('Icon'))) {
  const Icon = K[name as keyof typeof K] as typeof K.CheckIcon;
  views[name] = () => <span aria-label={name} data-demo-icon=""><Icon width={24} height={24}/></span>;
}

export const previewNames = Object.freeze(Object.keys(views).sort());
export function mountPreview(host: HTMLElement, name: string) {
  const Example = Object.hasOwn(views, name) ? views[name] : undefined;
  if (!Example) return undefined;
  return render(() => <Example/>, host);
}
export function usage(name: string) {
  return (Object.hasOwn(__SOLID_USAGE__, name) ? __SOLID_USAGE__[name] : undefined) ?? (name.endsWith('Icon') && previewNames.includes(name)
    ? `import { ${name} } from "@adsq/solid-kit";\n\nexport default function Example() {\n  return <${name} width={24} height={24}/>;\n}`
    : undefined);
}
