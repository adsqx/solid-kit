// Questions one after another, from a Card, choices and a field.
import { For, Show, createMemo, createSignal, splitProps } from "solid-js";
import { KitButton } from "./button";
import { Card, type CardProps } from "./card";
import { Checkbox, RadioGroup } from "./choice";
import { TextField } from "./field";
import { give, type Slot } from "./presentation";
import "./questionnaire.css";

export type Question = { id: string; title: Slot; hint?: Slot; options?: readonly { value: string; label: string; hint?: Slot }[] | undefined; /** Several answers. */ many?: boolean | undefined; /** Label of a field for an answer in own words. */ own?: string | undefined; optional?: boolean | undefined };
export type Answer = { chosen: string[]; own: string };
/** A few questions, one at a time: a form a model asks, or the first steps of an app. */
export function Questionnaire(props: Omit<CardProps, "children" | "title" | "footer"> & { questions: readonly Question[]; onDone: (answers: Record<string, Answer>) => void; backLabel?: string | undefined; nextLabel?: string | undefined; skipLabel?: string | undefined; doneLabel?: string | undefined }) {
  const [asked, card] = splitProps(props, ["questions", "onDone", "backLabel", "nextLabel", "skipLabel", "doneLabel"]), [at, go] = createSignal(0), [answers, setAnswers] = createSignal<Record<string, Answer>>({});
  const question = createMemo(() => asked.questions[Math.min(at(), asked.questions.length - 1)]), last = () => at() >= asked.questions.length - 1;
  const answer = () => answers()[question()?.id ?? ""] ?? { chosen: [], own: "" }, answered = () => answer().chosen.length > 0 || answer().own.trim() !== "";
  const put = (change: Partial<Answer>) => { const id = question()?.id; if (id !== undefined) setAnswers(all => ({ ...all, [id]: { ...answer(), ...change } })); };
  let box: HTMLElement | undefined;
  // The card is a new one at every step: focus goes to it, and a reader says its question.
  const step = (to: number) => { go(to); queueMicrotask(() => box?.focus({ preventScroll: true })); };
  const next = () => { if (last()) asked.onDone(answers()); else step(at() + 1); };
  return <Show when={question()} keyed>{now => <Card tabIndex={-1} {...card} ref={element => { box = element; give(card.ref, element); }} title={now.title} hint={now.hint} actions={<small class="kit-hint">{at() + 1} / {asked.questions.length}</small>} footer={<div class="kit-question-foot">
      <KitButton look="quiet" disabled={at() === 0} onClick={() => step(at() - 1)}>{asked.backLabel ?? "Back"}</KitButton>
      <KitButton look="solid" disabled={!answered() && !now.optional} onClick={next}>{!answered() && now.optional ? asked.skipLabel ?? "Skip" : last() ? asked.doneLabel ?? "Done" : asked.nextLabel ?? "Next"}</KitButton></div>}>
    <div class="kit-questions">{now.options && (now.many
      ? <div class="kit-radios"><For each={now.options}>{option => <Checkbox hint={option.hint} checked={answer().chosen.includes(option.value)} onChange={on => put({ chosen: on ? [...answer().chosen, option.value] : answer().chosen.filter(value => value !== option.value) })}>{option.label}</Checkbox>}</For></div>
      : <RadioGroup label={typeof now.title === "string" ? now.title : "Answer"} options={now.options} value={answer().chosen[0]} onChange={value => put({ chosen: [value] })}/>)}
      {now.own !== undefined && <TextField label={now.own} value={answer().own} onInput={event => put({ own: event.currentTarget.value })}/>}</div></Card>}</Show>;
}
