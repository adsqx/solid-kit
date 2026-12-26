/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { createContext, memo, useContext, useEffect, useState, type SyntheticEvent } from "react";
import { KitButton } from "./button";
import { Fold } from "./card";
import { CodeBlock } from "./code";
import { CheckIcon, CloseIcon } from "./icons";
import { cls, has, part, type Part, type Slot } from "./presentation";
import { allSources, begun, duration, opens, safeLink, shown, summary, traceTitle, word, type StepState, type TraceItem, type TraceLabels } from "../../src/trace-model";
import { Spinner } from "./values";
import "../../src/trace.css";

export type { StepState, TraceItem, TraceKind, TraceLabels, TraceStatus } from "../../src/trace-model";

type Shared = { labels?: TraceLabels | undefined; onApprove?: ((id: string, approved: boolean) => void) | undefined; renderDetail?: ((item: TraceItem) => Slot) | undefined };
const Around = /* @__PURE__ */ createContext<Shared>({});

/** Open while `wanted` says so, until the reader folds or unfolds it. */
function useFolding(open: boolean | undefined, wanted: boolean | undefined) {
  const [mine, setMine] = useState<boolean>(), now = open ?? mine ?? wanted;
  // A state that we did not set came from the reader: a click, the keyboard or find in page.
  return { open: now, toggle: (event: SyntheticEvent<HTMLDetailsElement>) => { const details = event.currentTarget; if (event.target === details && wanted !== undefined && details.open !== now) setMine(details.open); } };
}

/** The time a step took, counted up once a second while it runs. */
function useElapsed(start: number | undefined, end: number | undefined, running: boolean) {
  const counting = running && start !== undefined && end === undefined, [now, setNow] = useState<number>();
  useEffect(() => {
    if (!counting) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [counting]);
  const to = end ?? (counting ? now : undefined);
  return start === undefined || to === undefined ? undefined : duration(to - start, end === undefined);
}
// A screen reader in a chat log must not hear the clock every second.
const badge = (note: Slot, time: string | undefined) => (has(note) || time) && <small aria-live="off">{has(note) ? note : time}</small>;

function Mark({ state, labels }: { state: StepState; labels?: TraceLabels | undefined }) {
  return <span className="kit-trace-mark" data-state={state} role="img" aria-label={word(labels, state)}>
    {state === "running" ? <Spinner/> : state === "done" ? <CheckIcon/> : state === "failed" || state === "error" ? <CloseIcon/> : <span className="kit-dot" data-status={state === "approval" ? "busy" : "offline"}/>}
  </span>;
}

export type TraceProps = Omit<Parameters<typeof Fold>[0], "badge" | "title"> & {
  /** With `steps` it says what happens now when not given. */ title?: Slot;
  state?: StepState | undefined; note?: Slot; labels?: TraceLabels | undefined;
  /** The trace draws these, opens while they run or wait and folds when they are over. `open` takes that back. */
  steps?: readonly TraceItem[] | undefined;
  onApprove?: ((id: string, approved: boolean) => void) | undefined;
  /** Draws the `detail` of a step, as Markdown for one. */ renderDetail?: ((item: TraceItem) => Slot) | undefined;
};
/** A fold with TraceSteps in it, written by hand or drawn from `steps`. `labels`: the words in another language. */
export function Trace({ state, note, title, className, children, labels, steps, onApprove, renderDetail, open, onToggle, ...rest }: TraceProps) {
  const data = steps && summary(steps), now = state ?? data?.state;
  const fold = useFolding(open, data && (data.state === "running" || data.state === "approval"));
  const time = useElapsed(data?.reasoning && !data.current ? undefined : data?.start, data?.end, data?.state === "running");
  const words = title ?? (data && traceTitle(data, steps!.length, labels));
  return <Around value={{ labels, onApprove, renderDetail }}>
    <Fold {...rest} className={cls("kit-trace", className)} open={fold.open} onToggle={event => { onToggle?.(event); fold.toggle(event); }}
      title={<>{now && <Mark state={now} labels={labels}/>}{steps ? <span className="kit-trace-now" aria-live="polite">{words}</span> : words}</>}
      badge={badge(note, time)}><ol>{steps && <Steps items={steps}/>}{children}</ol></Fold></Around>;
}

const Steps = ({ items }: { items: readonly TraceItem[] }) => items.map(item => <Drawn key={item.id} item={item}/>);

const Drawn = /* @__PURE__ */ memo(function Drawn({ item }: { item: TraceItem }) {
  const { labels, onApprove, renderDetail } = useContext(Around), sources = allSources(item);
  return <TraceStep data-kind={item.kind} title={item.title} state={item.status} startedAt={item.startedAt} endedAt={item.endedAt} waited={item.waited}
    href={safeLink(item.url)} autoOpen={opens(item)} input={shown(item.input)} output={shown(item.output)}
    detail={item.detail && renderDetail ? renderDetail(item) : item.detail} note={sources ? word(labels, "sources", item.children!.length) : undefined}
    onDecide={onApprove && (approved => onApprove(item.id, approved))}>
    {!item.children?.length ? null : sources ?
      <ul className="kit-trace-sources">{item.children.map(source => { const url = safeLink(source.url); return <li key={source.id}>{url ? <a href={url} target="_blank" rel="noopener noreferrer">{source.title}</a> : <span>{source.title}</span>}</li>; })}</ul> :
      <ol><Steps items={item.children}/></ol>}
  </TraceStep>;
});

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
  const { title, href, state = "done", note, icon, input, output, inputLabel, outputLabel, detail, startedAt, endedAt, waited, onDecide, open, autoOpen, labels: own, children, ...rest } = props;
  const around = useContext(Around), labels = own ?? around.labels, asks = state === "approval" && !!onDecide;
  const fold = useFolding(open, autoOpen), time = useElapsed(begun({ startedAt, waited }), endedAt, state === "running");
  const head = <>{has(icon) ? <span className="kit-trace-mark" data-state={state}>{icon}</span> : <Mark state={state} labels={labels}/>}{title}</>;
  const code = (heading: Slot, body: Slot) => typeof body === "string" ? <CodeBlock title={heading}>{body}</CodeBlock> : body;
  return <li {...part("kit-step", rest)} data-state={state} aria-busy={state === "running" || undefined}>
    {has(input) || has(output) || has(detail) || has(children) || asks ? <Fold open={fold.open} onToggle={fold.toggle} title={head} badge={badge(note, time)}>
      {has(detail) && <div className="kit-trace-text" data-tone={state === "error" || state === "failed" ? "down" : undefined}>{detail}</div>}
      {href && <a className="kit-trace-link" href={href} target="_blank" rel="noopener noreferrer">{href}</a>}
      {has(input) && code(inputLabel ?? word(labels, "input"), input)}{has(output) && code(outputLabel ?? word(labels, "output"), output)}
      {asks && <div className="kit-trace-approve"><KitButton look="solid" onClick={() => onDecide(true)}>{word(labels, "approve")}</KitButton><KitButton onClick={() => onDecide(false)}>{word(labels, "deny")}</KitButton></div>}
      {children}</Fold> :
      <div className="kit-step-line"><span className="kit-title">{href ? <a href={href}>{head}</a> : head}</span>{badge(note, time)}</div>}
  </li>;
}
