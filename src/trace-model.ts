// The steps of a model or an agent as plain objects, and what all three frameworks say about them. No provider and no
// protocol: an app turns its stream into these.
export type TraceKind = "reasoning" | "tool" | "search" | "task" | "source";
export type TraceStatus = "pending" | "running" | "done" | "error" | "approval";
export type TraceItem = {
  /** Stable and unique inside one trace. */ id: string;
  kind: TraceKind; title: string; status: TraceStatus;
  /** Epoch milliseconds. Without `endedAt` the time of a running step counts up. */ startedAt?: number | undefined; endedAt?: number | undefined;
  /** Milliseconds between `startedAt` and `endedAt` that passed in waiting for the reader's yes: they are not counted as work. */ waited?: number | undefined;
  /** A string is shown as it is, anything else as JSON. */ input?: unknown; output?: unknown;
  /** Prose: reasoning, the question of an approval, what went wrong. */ detail?: string | undefined;
  /** The link of a source. */ url?: string | undefined;
  children?: readonly TraceItem[] | undefined;
};
/** `waiting` and `failed` are the same as `pending` and `error`. */
export type StepState = "waiting" | "running" | "done" | "failed" | TraceStatus;

export const traceWords = {
  waiting: "waiting", pending: "pending", running: "running", done: "done", failed: "failed", error: "failed", approval: "needs approval",
  approve: "Approve", deny: "Deny", input: "Input", output: "Output", thinking: "Thinking", thought: "Thought for {}", steps: "Steps: {}", sources: "Sources: {}",
};
/** The words for states and buttons in another language. `{}` stands for the time or the number. */
export type TraceLabels = Partial<typeof traceWords>;
export const word = (labels: TraceLabels | undefined, key: keyof typeof traceWords, value: string | number = "") => (labels?.[key] ?? traceWords[key]).replace("{}", String(value));

/** Where the time of work begins: later by as long as the step waited for the reader. */
export const begun = (step: { startedAt?: number | undefined; waited?: number | undefined }) => step.startedAt === undefined ? undefined : step.startedAt + (step.waited ?? 0);
const waiting = (list: readonly TraceItem[]): number => list.reduce((sum, item) => sum + (item.waited ?? waiting(item.children ?? [])), 0);

/** `live`: the step still runs, so only whole seconds are shown. */
export function duration(ms: number, live?: boolean) {
  const time = Math.max(0, ms), seconds = Math.floor(time / 1000);
  if (seconds >= 60) return `${Math.floor(seconds / 60)} m ${seconds % 60} s`;
  if (live) return `${seconds} s`;
  return time < 1000 ? `${Math.round(time)} ms` : `${(time / 1000).toFixed(time < 10_000 ? 1 : 0)} s`;
}
export function shown(value: unknown) {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value === "string") return value;
  try { return JSON.stringify(value, null, 2) ?? String(value); } catch { return String(value); }
}
/** A link that came with a model's answer: web, mail or an address on the same site. Anything else is only words. */
export function safeLink(url: string | undefined) {
  // Browsers skip blanks and control characters inside a scheme.
  const bare = url?.replace(/[\u0000-\u0020]/g, "");
  return bare && (!/^[a-z][a-z0-9+.-]*:/i.test(bare) || /^(https?|mailto):/i.test(bare)) ? url : undefined;
}
export const allSources = (item: TraceItem) => !!item.children?.length && item.children.every(child => child.kind === "source");
/** Open by itself: reasoning while it comes, and whatever waits for the reader. */
export const opens = (item: TraceItem) => item.status === "approval" || item.status === "error" || item.status === "running" && item.kind === "reasoning";

/** What the head of a trace says about its steps. */
export function summary(items: readonly TraceItem[]) {
  let approval: TraceItem | undefined, running: TraceItem | undefined, failed = false, pending = false, start: number | undefined, end: number | undefined;
  const walk = (list: readonly TraceItem[]) => {
    for (const item of list) {
      if (item.status === "approval") approval ??= item;
      else if (item.status === "running") running = item;
      else if (item.status === "error") failed = true;
      else if (item.status === "pending") pending = true;
      if (item.startedAt !== undefined) start = Math.min(start ?? item.startedAt, item.startedAt);
      if (item.endedAt !== undefined) end = Math.max(end ?? item.endedAt, item.endedAt);
      if (item.children) walk(item.children);
    }
  };
  walk(items);
  const now = approval ?? running;
  const state: StepState = approval ? "approval" : running ? "running" : failed ? "error" : pending ? "pending" : "done";
  return { state, current: now, start: begun({ startedAt: start, waited: waiting(items) }), end: running && !approval ? undefined : end, reasoning: !!items.length && items.every(item => item.kind === "reasoning") };
}
export function traceTitle(of: ReturnType<typeof summary>, count: number, labels?: TraceLabels) {
  if (of.current) return of.current.kind === "reasoning" ? word(labels, "thinking") : of.current.title;
  if (of.reasoning && of.start !== undefined && of.end !== undefined) return word(labels, "thought", duration(of.end - of.start));
  return word(labels, "steps", count);
}
