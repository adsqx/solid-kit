# Solid Kit customization contract

Solid 1 components, native HTML where it keeps useful browser semantics, and ordinary CSS. This package is not a port of Radix or all shadcn recipes. Use the same component in different themes by changing its props and CSS, or compose lower-level surfaces when you need different markup.

## What you can style and control

| Export | Native props/ref go to | Internal hooks and intentional limits |
| --- | --- | --- |
| Card / CardHeader | Card root; CardHeader region via `parts.header` | `as` selects semantic tag; `eyebrow`, title, hint, actions, children and footer slots; `parts` for header/title/hint/actions/footer. Card assigns an accessible label unless supplied. |
| FoldCard | Native details | `parts.summary`, `parts.body`, badge and content slots. Native toggle behavior remains. |
| Dialog | Native dialog | `parts.header/heading/body`; widgets manage modal opening, Escape, IDs and focus. To cancel its Escape handling, prevent default in native `onCancel`. |
| Popover | `rootProps` → anchor wrapper; `panelProps` → surface | Trigger and content slots; historical direct class/style still target panel. Uses viewport-constrained width and an inline anchor, not a portal or a full collision engine. |
| Notifications | `triggerProps`, `cardProps`, `listProps` | Built from Popover + KitButton + Badge + Card + Rows/Row; icon, title, action/footer and row renderer slots. The disclosure button manages aria-expanded/controls. No polling, notification data source or badge default color required at app level. |
| Toast | Message container | `parts.content/close`, title, actions and body; close behavior and label managed by Toast. |
| Field | Label or div if `for` set | Custom control, icon and suffix slots; parts label/box/hint. Use FormField to simplify wired descriptions/errors. |
| FormField | `parts.root` | Render one native input with the provided id/ARIA props; parts root/label/box/hint/error. Does not replace app validation or call a server. |
| TextField / TextAreaField / SelectField | Input / textarea / select | Native constraints, name, value, handlers and ref stay on the actual control. TextField covers text-like types; select children are ordinary options. The wrapper's `rootClass` is separate from the control's class. |
| Segments | Group div | Option label is JSX; `optionProps` for each button. The group manages selected, disabled and activation. Not a tab navigator. |
| Slider | Label wrapper; `inputProps` for native range | `labelProps` and `outputProps`; managed `onInput(number)` uses native constraints. |
| Table | Scroll div | Head and body slots; `parts.table/head/body` apply on native elements. Use `parts.table.style` for CSS `table-layout: fixed` when appropriate. The scroll-fade is applied only when the table overflows horizontally. Keep native table semantics if columns can stack poorly. |
| Rows / Row | UL / LI | Row lead/title/note/value/detail/actions; parts lead/main/value/actions. |
| Facts / Fact | DL / item div | JSX labels/values and Fact term/value parts. |
| Stat | Metric div | JSX label/value/unit/detail and parts label/value/detail. |
| Badge, StatusDot, DotStrip, DotMeter, Empty, Message, Wait | Underlying span/div/p | Styling and native passthrough. StatusDot/DotStrip are decorative by default. Meter retains its valid ARIA range; Wait labels are announced politely. |
| KitButton / KitLink | Button / anchor | Owns look/tone and busy/arrow treatment, native submit/navigation and focus are preserved. |
| Avatar / Coin | Outer span | Decorative unless explicitly named; CSS size/radius; Coin uses separately served asset path for symbols outside inline glyphs. |
| LineChart / RingDial | Outer div | `parts.svg`, chart tooltip or ring center. Default stroke/hover behavior stays internal; RingDial can take whole JSX center slot; native pointer/keyboard chart handlers are intentionally reserved. |
| Tabs / TabsList / TabsTrigger / TabsPanel | Their native root elements | Controlled or uncontrolled value, automatic or manual activation, horizontal/vertical wiring. `aria-label` on list, structure composed by caller. |
| ActionMenu / Combobox | Root style hooks; combobox `inputProps` for the text input | Custom labels/content/filter/renderers. Listbox options must not nest independent focusable controls. No submenu system, virtualization, multi-select, async source, portal or collision-aware positioning here. |
| Icons | Native SVG | Native styles/classes/viewBox/ARIA available. Decorative by default; opt into an accessible name explicitly. |
| Each | No DOM root | `of`, unique keys via `by`, fallback and reactive item accessor. Immutable snapshots still rebuild their key map; unchanged keyed rows keep DOM and do not forward repeated identical records, stable fine-grained lists may use native `For` directly. |
| coinMarks and exported types | None | Data, not components. |

`class`, `classList`, CSS `style`, `parts` and documented CSS variables are additive. Preserve semantically significant attributes such as label associations and roles unless deliberately changing the pattern. Internal classes are public only where documented; use callbacks/explicit parts for internals that aren't exposed as separate components.

## Example: same notifications in two designs

```tsx
<Notifications
  label="Notifications"
  unreadLabel={(n) => `Notifications, ${n} unread`}
  items={notifications()}
  empty="You're caught up."
  triggerProps={{ class: "toolbar-bell" }}
  cardProps={{
    classList: { monochrome: terminalMode() },
    style: { "--kit-radius": terminalMode() ? "4px" : "22px" },
  }}
  renderRow={(notice) => (
    <Row
      lead={notice.lead}
      title={notice.title}
      note={notice.note}
      parts={{ main: { class: "notification-copy" } }}
    />
  )}
/>
```

For a marked-up form, set native `required`, `name`, `disabled`, `onInput` and submit with a form. Use individual `error` slots after validation and an application-owned error summary when handling multiple invalid inputs.

## Remaining release gates

The examples verify the covered patterns on Chromium desktop and phone emulation; they do not prove a full catalog port. Missing or partial patterns include a resizable panel, a calendar/date picker, nested/checkbox menus, drawer/sheet variants, async multi-select with search and an accessible virtualized command palette. Validate VoiceOver/NVDA, Firefox/Safari, physical mobile, SSR/hydration, high zoom and RTL across the whole kit before claiming parity. A portal that changes server markup or positioning should land in its own reviewed change.
