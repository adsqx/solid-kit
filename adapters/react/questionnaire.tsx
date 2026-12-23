/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useState } from "react";
import { KitButton } from "./button";
import { Card, type CardProps } from "./card";
import { Checkbox, RadioGroup } from "./choice";
import { TextField } from "./field";
import { useElement, type Slot } from "./presentation";
import "../../src/questionnaire.css";

export type Question = { id: string; title: Slot; hint?: Slot; options?: readonly { value: string; label: string; hint?: Slot }[] | undefined; /** Several answers. */ many?: boolean | undefined; /** Label of a field for an answer in own words. */ own?: string | undefined; optional?: boolean | undefined };
export type Answer = { chosen: string[]; own: string };
/** A few questions, one at a time: a form a model asks, or the first steps of an app. */
export function Questionnaire(props: Omit<CardProps, "children" | "title" | "footer"> & { questions: readonly Question[]; onDone: (answers: Record<string, Answer>) => void; backLabel?: string | undefined; nextLabel?: string | undefined; skipLabel?: string | undefined; doneLabel?: string | undefined }) {
  const { questions, onDone, backLabel, nextLabel, skipLabel, doneLabel, ref, ...card } = props;
  const [index, go] = useState(0), [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [box, connect] = useElement(ref), at = Math.min(index, questions.length - 1), now = questions[at];
  if (!now) return null;
  const answer = Object.hasOwn(answers, now.id) ? answers[now.id]! : { chosen: [], own: "" };
  const answered = answer.chosen.length > 0 || !!answer.own.trim(), last = at === questions.length - 1;
  const put = (change: Partial<Answer>) => setAnswers(all => ({ ...all, [now.id]: { ...answer, ...change } }));
  const step = (to: number) => { go(to); queueMicrotask(() => box.current?.focus({ preventScroll: true })); };
  return <Card key={now.id} tabIndex={-1} {...card} ref={connect} title={now.title} hint={now.hint} actions={<small className="kit-hint">{at + 1} / {questions.length}</small>} footer={<div className="kit-question-foot">
    <KitButton look="quiet" disabled={!at} onClick={() => step(at - 1)}>{backLabel ?? "Back"}</KitButton>
    <KitButton look="solid" disabled={!answered && !now.optional} onClick={() => last ? onDone(answers) : step(at + 1)}>
      {!answered && now.optional ? skipLabel ?? "Skip" : last ? doneLabel ?? "Done" : nextLabel ?? "Next"}</KitButton></div>}>
    <div className="kit-questions">{now.options && (now.many
      ? <div className="kit-radios">{now.options.map(item => <Checkbox key={item.value} hint={item.hint} checked={answer.chosen.some(v => v === item.value)}
        onChange={on => put({ chosen: on ? [...answer.chosen, item.value] : answer.chosen.filter(v => v !== item.value) })}>{item.label}</Checkbox>)}</div>
      : <RadioGroup label={typeof now.title === "string" ? now.title : "Answer"} options={now.options} value={answer.chosen[0]} onChange={v => put({ chosen: [v] })}/>)}
      {now.own !== undefined && <TextField label={now.own} value={answer.own} onChange={event => put({ own: event.currentTarget.value })}/>}</div>
  </Card>;
}
