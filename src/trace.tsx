// What a model or an agent did on the way to an answer: reasoning, calls of tools, searches, tasks and sources.
// Write the steps by hand, or give `Trace` plain objects (see trace-model.ts) that follow a stream.
import { For, Show, createContext, createMemo, createSignal, flag, onCleanup, splitProps, untrack, useContext, watch, type Accessor } from "#solid";
import { KitButton } from "./button";
import { Fold } from "./card";
import { CodeBlock } from "./code";
import { Each } from "./each";
import { CheckIcon, CloseIcon } from "./icons";
import { cls, give, has, invoke, once, root, type Part, type Slot } from "./presentation";
import { allSources, begun, duration, opens, safeLink, shown, summary, traceTitle, word, type StepState, type TraceItem, type TraceLabels } from "./trace-model";
import { Spinner } from "./values";
import "./trace.css";

export type { StepState, TraceItem, TraceKind, TraceLabels, TraceStatus } from "./trace-model";

type Shared = { labels?: TraceLabels | undefined; onApprove?: ((id: string, approved: boolean) => void) | undefined; renderDetail?: ((item: Accessor<TraceItem>) => Slot) | undefined };
const Around = createContext<Shared>({});

/** Open while `wanted` says so, until the reader folds or unfolds it. */
function folding(open: () => boolean | undefined, wanted: () => boolean | undefined) {
  const [mine, setMine] = createSignal<boolean>();
  const now = () => open() ?? mine() ?? wanted();
  return {
    open: now,
    // A state that we did not set came from the reader: a click, the keyboard or find in page.
    toggle: (event: Event) => { const details = event.currentTarget as HTMLDetailsElement; if (event.target === details && wanted() !== undefined && details.open !== now()) setMine(details.open); },
  };
}

/** The time a step took, counted up once a second while it runs. */
function elapsed(start: () => number | undefined, end: () => number | undefined, running: () => boolean) {
  const [now, setNow] = createSignal<number>();
  const counting = createMemo(() => running() && start() !== undefined && end() === undefined);
  watch(counting, on => {
    if (!on) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    onCleanup(() => clearInterval(timer));
  });
  return createMemo(() => {
    const from = start(), to = end() ?? (counting() ? now() : undefined);
    return from === undefined || to === undefined ? undefined : duration(to - from, end() === undefined);
  });
}
// A screen reader in a chat log must not hear the clock every second.
const badge = (note: Accessor<Slot>, time: Accessor<string | undefined>) => <Show when={has(note()) || time()}><small aria-live="off">{has(note()) ? note() : time()}</small></Show>;

const marks = (state: StepState) => state === "running" ? <Spinner/> : state === "done" ? <CheckIcon/> : state === "failed" || state === "error" ? <CloseIcon/> : <span class="kit-dot" data-status={state === "approval" ? "busy" : "offline"}/>;
const Mark = (props: { state: StepState; labels?: TraceLabels | undefined }) => <span class="kit-trace-mark" data-state={props.state} role="img" aria-label={word(props.labels, props.state)}>{marks(props.state)}</span>;

export type TraceProps = Omit<Parameters<typeof Fold>[0], "badge" | "title"> & {
  /** With `steps` it says what happens now when not given. */ title?: Slot;
  state?: StepState | undefined; note?: Slot; labels?: TraceLabels | undefined;
  /** The trace draws these, opens while they run or wait and folds when they are over. `open` takes that back. */
  steps?: readonly TraceItem[] | undefined;
  onApprove?: ((id: string, approved: boolean) => void) | undefined;
  /** Draws the `detail` of a step, as Markdown for one. It is called once for a step; read the item inside. */
  renderDetail?: ((item: Accessor<TraceItem>) => Slot) | undefined;
};
/** A fold with TraceSteps in it, written by hand or drawn from `steps`. `labels`: the words in another language. */
export function Trace(props: TraceProps) {
  const [own, rest] = splitProps(props, ["state", "note", "title", "class", "children", "labels", "steps", "onApprove", "renderDetail", "open", "onToggle", "ref"]);
  const data = createMemo(() => own.steps && summary(own.steps));
  const state = () => own.state ?? data()?.state, title = once(own, "title"), note = once(own, "note");
  const fold = folding(() => own.open as boolean | undefined, () => { const now = data()?.state; return now === undefined ? undefined : now === "running" || now === "approval"; });
  const time = elapsed(() => data()?.reasoning && !data()?.current ? undefined : data()?.start, () => data()?.end, () => data()?.state === "running");
  const words = () => title() ?? (data() && traceTitle(data()!, own.steps!.length, own.labels));
  return <Around.Provider value={{ get labels() { return own.labels; }, get onApprove() { return own.onApprove; }, get renderDetail() { return own.renderDetail; } }}>
    <Fold {...rest} ref={element => give(own.ref, element)} class={cls("kit-trace", own.class)} open={fold.open()}
      onToggle={event => { invoke(own.onToggle, event); fold.toggle(event); }}
      title={<><Show when={state()}>{now => <Mark state={now()} labels={own.labels}/>}</Show><Show when={own.steps} fallback={words()}><span class="kit-trace-now" aria-live="polite">{words()}</span></Show></>}
      badge={badge(note, time)}>
      <ol><Show when={own.steps}>{steps => <Steps items={steps()}/>}</Show>{own.children}</ol></Fold></Around.Provider>;
}

const Steps = (props: { items: readonly TraceItem[] }) => <Each of={props.items} by={item => item.id}>{item => <Drawn item={item()}/>}</Each>;

function Drawn(props: { item: TraceItem }) {
  const around = useContext(Around), item = () => props.item;
  const said = createMemo(() => !!item().detail), custom = createMemo(() => said() && around.renderDetail ? untrack(() => around.renderDetail!(item)) : undefined);
  const sources = createMemo(() => allSources(item()));
  return <TraceStep data-kind={item().kind} title={item().title} state={item().status} startedAt={item().startedAt} endedAt={item().endedAt} waited={item().waited}
    href={safeLink(item().url)} autoOpen={opens(item())} input={shown(item().input)} output={shown(item().output)}
    detail={custom() ?? item().detail} note={sources() ? word(around.labels, "sources", item().children!.length) : undefined}
    onDecide={around.onApprove && (approved => around.onApprove?.(item().id, approved))}>
    <Show when={item().children?.length}>
      <Show when={sources()} fallback={<ol><Steps items={item().children!}/></ol>}>
        <ul class="kit-trace-sources"><For each={item().children}>{source => <li><Show when={safeLink(source.url)} fallback={<span>{source.title}</span>}>{url => <a href={url()} target="_blank" rel="noopener noreferrer">{source.title}</a>}</Show></li>}</For></ul>
      </Show>
    </Show>
  </TraceStep>;
}

export type TraceStepProps = Omit<Part<HTMLLIElement>, "title"> & {
  title: Slot; href?: string | undefined; state?: StepState | undefined; /** How long it took, what it cost. Without it the time between `startedAt` and `endedAt`. */ note?: Slot; icon?: Slot;
  input?: Slot; output?: Slot; inputLabel?: Slot; outputLabel?: Slot;
  /** Prose under the title: reasoning, the question of an approval, what went wrong. */ detail?: Slot;
  startedAt?: number | undefined; endedAt?: number | undefined; /** Milliseconds of that time spent in waiting for the reader. */ waited?: number | undefined;
  /** With the state "approval", buttons that answer. */ onDecide?: ((approved: boolean) => void) | undefined;
  open?: boolean | undefined; /** Open while true, until the reader folds or unfolds it. */ autoOpen?: boolean | undefined; labels?: TraceLabels | undefined;
};
/** One step. With `input`, `output`, `detail` or children it opens; without them it is a line, and with `href` a link. */
export function TraceStep(props: TraceStepProps) {
  const attrs = root(props, ["title", "href", "state", "note", "icon", "input", "output", "inputLabel", "outputLabel", "detail", "startedAt", "endedAt", "waited", "onDecide", "open", "autoOpen", "labels", "children"], "kit-step",
    { get "aria-busy"() { return flag(props.state === "running" || undefined); }, get "data-state"() { return props.state ?? "done"; } }), around = useContext(Around);
  const input = once(props, "input"), output = once(props, "output"), more = once(props, "children"), detail = once(props, "detail"), note = once(props, "note");
  const labels = () => props.labels ?? around.labels, asks = createMemo(() => props.state === "approval" && !!props.onDecide);
  const folds = createMemo(() => has(input()) || has(output()) || has(detail()) || has(more()) || asks());
  const fold = folding(() => props.open, () => props.autoOpen);
  const time = elapsed(() => begun(props), () => props.endedAt, () => props.state === "running");
  const head = () => <><Show when={props.icon} fallback={<Mark state={props.state ?? "done"} labels={labels()}/>}>{icon => <span class="kit-trace-mark" data-state={props.state ?? "done"}>{icon()}</span>}</Show>{props.title}</>;
  // Words that still come are written into the same block.
  const code = (label: () => Slot, body: Accessor<Slot>) => { const text = createMemo(() => typeof body() === "string"); return <Show when={text()} fallback={body()}><CodeBlock title={label()}>{body()}</CodeBlock></Show>; };
  return <li {...attrs}>
    <Show when={folds()} fallback={<div class="kit-step-line"><span class="kit-title"><Show when={props.href} fallback={head()}><a href={props.href}>{head()}</a></Show></span>{badge(note, time)}</div>}>
      <Fold open={fold.open()} onToggle={fold.toggle} title={head()} badge={badge(note, time)}>
        <Show when={has(detail())}><div class="kit-trace-text" data-tone={props.state === "error" || props.state === "failed" ? "down" : undefined}>{detail()}</div></Show>
        <Show when={props.href}><a class="kit-trace-link" href={props.href} target="_blank" rel="noopener noreferrer">{props.href}</a></Show>
        <Show when={has(input())}>{code(() => props.inputLabel ?? word(labels(), "input"), input)}</Show><Show when={has(output())}>{code(() => props.outputLabel ?? word(labels(), "output"), output)}</Show>
        <Show when={asks()}><div class="kit-trace-approve"><KitButton look="solid" onClick={() => props.onDecide?.(true)}>{word(labels(), "approve")}</KitButton><KitButton onClick={() => props.onDecide?.(false)}>{word(labels(), "deny")}</KitButton></div></Show>
        {more()}</Fold></Show></li>;
}
