// Canonical cross-framework documentation. A group is editorial, not an API namespace.
const sections = [
["surfaces","Surfaces & layout","Frame content, divide space and organise related controls.",`
Card|A surface that keeps a heading, body and actions together.|Use it for one coherent task. Put context in the eyebrow, the subject in the title and supporting information in the body.
CardHeader|The heading area of a card, without the card surface.|Use it to give an existing surface the same title, hint and action alignment as a Card.
Fold|An expandable disclosure that leaves its heading in view.|Keep the heading meaningful while collapsed. Put the optional detail inside the disclosure.
FoldCard|A card whose content can be folded away.|Use this instead of placing a second card inside a disclosure when an entire section is optional.
Accordion|A group of related disclosures.|Give each item a stable ID and a short heading. Choose single-open behaviour when the answers are alternatives.
Separator|A quiet visual break between sections.|Place it between groups of related content; use a heading, not a divider alone, to describe the next section.
AspectRatio|A frame that keeps its shape as the available width changes.|Set a width-to-height ratio for media or artwork. The frame supplies the height; content fills the space.
ScrollArea|A labelled region with its own native scroll area.|Constrain one dimension and use it for an independent list or log rather than introducing a second page scroll.
Split|Two adjacent panes separated by a movable divider.|Provide both pane bodies and give the divider an accessible label that describes the size being changed.
Carousel|A horizontal strip of items that snaps into position.|Give every slide a consistent width and a meaningful label. Keep normal page scrolling available outside the strip.
Prose|Typography for a flow of headings, paragraphs, lists and code.|Wrap editorial HTML in one Prose block rather than setting margins element by element.
ButtonGroup|A shared frame for related actions.|Group alternatives that operate on the same object. Use individual button labels so each action still makes sense on its own.
`],
["actions","Actions & menus","Start an action, reveal choices or find a command.",`
KitButton|A button for actions inside the current view.|Use a verb for its label. Choose a solid appearance for the main action and a lighter appearance for its neighbours.
KitLink|An anchor for navigation, styled with kit tokens.|Give it a real destination. Use a button instead when the action only changes local state.
Toggle|A button with a persistent pressed state.|Use it for a reversible action such as pinning an item. Keep the label steady when the state changes.
ToggleGroup|Related toggle buttons with a shared selection model.|Give each option a stable value and decide whether the interaction requires one choice or permits several.
ActionMenu|A trigger that opens a menu of contextual actions.|Build the action list from the current record and give the trigger a name that identifies what the actions apply to.
ContextMenu|A menu attached to an interaction area.|Attach it to the content the actions affect. Keep critical actions reachable without a pointer context menu.
Menubar|A row of top-level menus.|Use it for grouped commands, not for normal page navigation. Keep menu labels short and distinct.
MenuItem|A selectable item inside a menu.|Give it a concise action label and attach the command at selection time.
MenuCheck|A menu entry that exposes a checked state.|Use a checkbox entry for an independent setting or a radio entry for a mutually exclusive choice.
MenuGroup|A logical group of related entries inside a menu.|Group commands by purpose. Give a labelled group a MenuLabel so its purpose is understandable.
MenuLabel|A non-interactive caption inside a menu.|Place it before the commands it introduces. Do not use a disabled action as a substitute for a label.
MenuLine|A separator between sections of a menu.|Use it sparingly between different kinds of actions, especially before destructive commands.
SubMenu|A nested list of commands inside a parent menu.|Keep the trigger descriptive and nesting shallow; a large command set is often easier to search.
Command|A searchable collection of named commands.|Provide meaningful item labels and connect each selected command to an action in your application.
CommandDialog|A command picker presented as a dialog.|Start with a visible trigger and restore focus to it when the picker closes.
`],
["inputs","Forms & selection","Collect values, validate input and choose between options.",`
TextField|A labelled, single-line text input.|Connect its value to application state. Use the label for the field name and the hint for the expected format.
TextAreaField|A labelled input for several lines of text.|Use it for editable notes and descriptions. Keep the label visible even when the field has content.
Field|A label, control slot and supporting text grouped as one field.|Place a custom control in the field and associate its visible label and error message with the actual input.
FormField|A field wrapper for composing your own form controls.|Use it when the application owns the input markup but the field should share the kit’s label, hint and validation rhythm.
InputGroup|A frame for an input and adjacent affordances.|Use a prefix for fixed context such as a username marker; do not make that prefix part of the stored value.
SelectField|A field built around a native select element.|Prefer it when the operating system’s picker is appropriate and the option list is small.
Select|A button-triggered list for choosing a value.|Give options stable machine values and human-readable labels. Keep selection separate from the displayed label.
Combobox|An editable picker that filters a list of options.|Use it for larger lists. Test the empty-result state as well as keyboard selection.
CodeField|A segmented input for a short verification code.|Choose the expected length and keep the code as text so leading zeroes survive.
Slider|A range control for adjusting one numeric value.|Set a meaningful range and label. Display the current value when the exact number matters.
NumberField|A number with an optional unit that can be typed, stepped with keys or buttons, and dragged by its name.|Set min, max and step. Commit work such as an undo entry on value commit, which fires once for a whole drag.
ColorField|A colour typed in any CSS form or picked from a saturation square with hue and opacity sliders.|Keep a few project colours in swatches. The value is a string, so it can go straight into a style.
RangeSlider|Two thumbs on one line for a from-to range, by mouse, touch or keys.|Use it for filters such as price or time. Format the values with their unit and commit expensive searches on value commit.
TagsInput|Several short words typed one by one and shown as removable chips.|Enter or a comma adds one and a paste adds many. Set a maximum and check each word when not every text is allowed.
FileDrop|An area that takes dropped files or opens the file picker when pressed.|State what may be sent and how large. Show each accepted file with an Attachment and its progress.
Stepper|The turns of a multi-step task, with the current one marked.|Keep labels short. Let people return to finished steps when nothing would be lost.
Checkbox|A checkbox with an independent checked state.|Use it for an optional setting or an item in a multiple selection. A readable label should explain what checking means.
Switch|An on/off setting that takes effect immediately.|Use a stable label for the setting itself and let the switch communicate its current state.
RadioGroup|A single selection among labelled options.|Give the group a meaningful label and use stable option values rather than display strings as IDs.
Tiles|One choice out of a wall of cards.|Use it for plans, places or ways of delivery. A picture, a line above and a line below are optional; the cards are native radio buttons.
Segments|Compact adjacent choices with one active segment.|Use it to switch between peer views. Keep labels short enough to remain readable on mobile.
Questionnaire|A sequence of questions with structured answers.|Define questions and stable IDs in data. Handle completion in the host app rather than hard-coding submission into a field.
Calendar|A calendar grid for choosing dates.|Keep calendar values as dates rather than formatted display strings; use full date labels where dates are announced.
DatePicker|A date field that reveals a calendar on demand.|Use it for a single chosen date and keep the closed field readable before the calendar opens.
`],
["navigation","Navigation","Help people move between views and understand where they are.",`
Sidebar|A vertical navigation surface for an application.|Group destinations by task. Keep the current destination visibly distinct when the drawer opens on smaller screens.
NavMenu|A navigation list built from related destinations.|Use ordinary links for destinations so opening a link in another tab keeps working.
NavGroup|A labelled group of navigation items.|Use one short group name and keep items that belong to the same workflow together.
NavItem|One destination in a navigation list.|Give it a real address and mark the active destination without relying solely on colour.
Breadcrumb|A trail from a section root to the current view.|Present ancestors in order. The last item names the current page rather than linking back to itself.
Pagination|Controls for moving through numbered pages.|Keep the current page and page count in sync with the data, including after applying a filter.
Tabs|A controller for a group of tab panels.|Assign each trigger and panel the same stable value. Use tabs for sibling content in the same context.
TabsList|The labelled strip containing tab triggers.|Give the strip a name when the view contains more than one group of tabs.
TabsTrigger|The control that activates one tab panel.|Match the trigger value to its panel and use a short label that describes the destination.
TabsPanel|The content associated with a selected tab.|Keep each panel tied to its trigger’s value. Put panel-specific actions inside the panel.
`],
["layers","Overlays & feedback","Show more information without losing the current task.",`
Dialog|A modal surface for a focused task.|Give it a specific title and a clear way to close. Keep the initiating control available for focus restoration.
AlertDialog|A dialog for a decision that needs explicit confirmation.|Name the consequence in the body and use a specific verb on the confirming action.
Sheet|A panel that enters from an edge of the screen.|Use it for a secondary workflow that needs more room than a popover. Include a clear close action.
Popover|A surface anchored to a trigger.|Put short contextual controls or details here. Use a dialog instead when the task needs the user’s full attention.
HoverCard|A lightweight contextual card tied to a trigger.|Keep the trigger useful by itself. Do not hide essential instructions exclusively behind hover.
Tooltip|A brief label or explanation for a control.|Keep it short. A tooltip supplements an accessible control name; it does not replace one.
Toast|One transient notification in a toast stack.|Keep text short and reserve persistent or blocking messages for an inline alert or a dialog.
Toaster|The outlet where transient notifications are displayed.|Mount one outlet for the application and dispatch notifications from the actions that create them.
Notifications|A notification trigger with a list of notices.|Supply stable notices and connect read state and links to the host app; this example contains local sample data.
`],
["data","Data & collections","Display records, compare values and work with large lists.",`
Table|A native table in a labelled scrolling region.|Supply headers and native rows. Use a compact stacked treatment when the same records must work in narrow spaces.
DataTable|A windowed table for a large set of records.|Give every record a stable key and every column a label. Set viewport and row size so windowing matches the rendered rows.
RankedTable|A table for fully mounted rows whose ranking changes frequently.|Keep keys stable as order changes. Use a windowed DataTable instead when only a fraction of a long list should be mounted.
VirtualList|A list that mounts only the rows around its viewport.|Provide stable item keys, the row pitch and a constrained height. This kit primitive is distinct from the separate Solid Virtual Scroll library.
Tree|A keyboard-operable tree with one or several chosen items and a window for long lists.|Give every item a stable id and a short label. Set a height when there can be thousands of rows.
Each|A keyed collection renderer.|Choose a unique, stable key per record. Keep it independent of the current index when items can move or be replaced.
Row|One record with primary text and supporting details.|Use the title to identify the record and reserve its note or trailing content for secondary information.
Rows|A container for a sequence of Row components.|Use Rows for repeated records with a consistent layout instead of manually spacing independent list items.
Fact|A single label and value.|Keep the label short and put the primary information in the value, not in presentation-only markup.
Facts|A group of related label–value pairs.|Use it for metadata such as owner, date and status. Keep the facts in a useful reading order.
Stat|A prominent value with a label and optional context.|Include the unit when the number would be ambiguous and use the label to say what is being measured.
`],
["charts","Charts & meters","Show a trend, a distribution or progress at a glance.",`
LineChart|A line plot for a sequence of time-value points.|Pass ordered points and use consistent units. Label the chart with what the values represent. Give it the period before as well to draw it under the line, thin and dashed.
BarChart|A chart for comparing values across categories.|Keep category labels legible and use one value scale for the comparison.
Sparkline|A compact trend line intended to sit next to a value.|Use it for direction and shape, not exact readings; expose the numeric value separately.
RingDial|A ring chart for the shares of a whole.|Use non-negative shares and meaningful labels. Keep the number of segments small enough to distinguish them.
DotMeter|A value shown as a row of filled and unfilled dots.|Give it a label that explains the quantity and keep the values within the range expected by the component.
Track|A route drawn from a few points, with a light that runs along it.|Give a label to a map people should know about. Use the line look, without a label, for a small picture in a card.
DotStrip|A strip of dots for a busy or decorative indicator.|Use a nearby textual status when the activity itself needs to be announced.
`],
["states","Status & identity","Identify people and objects, and express system state.",`
Badge|A compact label for a category or state.|Keep the words short. Use tone as reinforcement, not as the only way to distinguish states.
Avatar|A small identity mark with a name-based fallback.|Provide the person’s name even when an image is available so the fallback remains useful.
Coin|An asset mark identified by its symbol.|Serve the kit’s coin artwork at the expected asset path, or configure a path in your application.
StatusDot|A small indicator for presence or availability.|Pair it with a textual status if the surrounding context does not already explain what the dot means.
Kbd|A typographic keycap for a keyboard shortcut.|Show the actual key combination the app supports. The keycap displays a shortcut; it does not register one.
Alert|An inline message with a title and optional detail.|Keep it next to the affected content. Use a dialog only when a response is required before continuing.
Message|A small inline status or helper message.|Place it close to the interaction that produced it; reserve stronger alert styling for important exceptions.
Empty|An explanation for a view with no records.|Say what is missing and, when there is a useful next step, make that step explicit.
Progress|A labelled indicator of task completion.|Provide a known percentage for determinate progress; do not invent a completion value for an unmeasured task.
Spinner|An animated sign that work is in progress.|Give it an accessible label and remove it when the operation settles, including on failure.
Skeleton|Placeholder lines shaped like the content that is loading.|Choose a line count that resembles the final content. Replace it with actual content or an error state.
Loader|A wait that says what it is waiting for, over a line that fills.|Change the note as the work moves on. Leave the value out when nothing is measured.
Wait|A compact waiting state with optional text.|Describe the operation when a generic loading message would not explain the delay.
`],
["decoration","Stickers & stamps","Put a hand-made accent on a page: things that stick, turn, run and fan out.",`
Sticker|A label with a rim that lands, floats, sways or can be dragged about.|Say one short thing per sticker and keep it off the text. A movable one also goes with the arrow keys and stays inside its box. Give one that is only an ornament aria-hidden.
Stamp|A rubber stamp with words around a ring.|Repeat a short phrase around the ring and put a sign in the middle. Readers hear the words once.
Marker|Words under a highlighter stroke.|Mark two or three words of a headline, not a whole sentence.
Marquee|A strip of short items that runs round and round.|Use it for things nobody has to read, such as rates or names. It stops under the pointer, in focus and for reduced motion.
Fan|Up to seven things held like a hand of cards.|Give it cards of the same size. The one that is pointed at or focused comes out of the hand.
`],
["conversation","Conversation","Compose messages, assistant traces and input controls.",`
ChatLog|A scrolling region for a sequence of conversation turns.|Supply the messages in chronological order and label the conversation so the region can be identified.
Bubble|A single message turn with optional author and status.|Set the direction to match the sender. Distinguish the speaker in text, not only by bubble colour.
ChatInput|A composer for drafting and submitting a message.|Keep the draft in application state and handle submission in the host. This example does not call an AI service.
Trace|A disclosure that groups the steps behind an operation: reasoning, tool calls, searches, tasks and sources.|Give it plain step objects and it opens while they run, folds when they are done and asks for approval, or write TraceStep children yourself.
TraceStep|One operation within a Trace.|Use a clear verb for the title and report waiting, running, approval, error or completed state from the real operation.
CodeBlock|A block of code with optional title and line numbers.|Pass the original code as text so formatting and copying stay accurate.
Attachment|A file summary with optional transfer progress.|Show the original name and a readable size. Only offer removal when the application can actually remove the file.
`],
["icons","Icons","Small, consistent marks for controls, indicators and navigation.",`
ChevronIcon|A downward chevron for a disclosure.
CloseIcon|A cross that marks a dismiss action.
SendIcon|An upward arrow for submitting or sending.
DownIcon|A downward arrow for direction or navigation.
StarIcon|An outline star for a favourite or saved item.
AlertIcon|A bell for alerts and notifications.
PlusIcon|A plus sign for creation or addition.
CheckIcon|A check mark for confirmation or selection.
RefreshIcon|A circular arrow for reloading or retrying.
SearchIcon|A magnifier for a search action or input.
InboxIcon|A tray for an inbox or received items.
SlidersIcon|Adjustment controls for settings or filters.
CopyIcon|Two sheets for copying content.
BackIcon|A left chevron for moving back.
NextIcon|A right chevron for moving forward.
CalendarIcon|A calendar mark for a date control.
MenuIcon|Three horizontal lines for a navigation menu.
MoreIcon|An ellipsis for further actions.
`]
];
export const slug = s => s.replace(/([a-z0-9])([A-Z])/g,'$1-$2').toLowerCase();
export const titleFor = s => s.replace(/^Kit(?=[A-Z])/,'').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/Icon$/,'Icon');
export const groups=sections.map(([id,title,sub,rows],i)=>({id,title,sub,index:i,items:rows.trim().split('\n').map(line=>{const [name,summary,guide]=line.split('|');return {name,slug:slug(name),title:titleFor(name),group:id,summary,guide:guide||'Use this mark beside a text label, or give its parent icon button an accessible name. The SVG is decorative and inherits its colour from the surrounding text.'};})}));
export const components=groups.flatMap(g=>g.items);
export const frameworks={solid:{title:'Solid',host:'solidkit.adsq.work',entry:'@adsq/solid-kit'},react:{title:'React',host:'reactkit.adsq.work',entry:'@adsq/react-kit'},angular:{title:'Angular',host:'angularkit.adsq.work',entry:'@adsq/angular-kit'}};
