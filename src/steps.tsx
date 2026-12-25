// Where one is in something done in turns: a checkout, a setup. Done steps can be gone back to.
import { Show, splitProps } from "solid-js";
import { Each } from "./each";
import { root, type Part } from "./presentation";
import "./steps.css";

export type Step = { id: string; label: string; note?: string | undefined };
export type StepperProps = Omit<Part<HTMLOListElement>, "children"> & {
  label: string; steps: readonly Step[]; /** Id of the step one is on. */ current: string;
  /** Given: the steps before the current one are buttons that go back. */ onCurrentChange?: ((id: string) => void) | undefined; vertical?: boolean | undefined;
};
export function Stepper(props: StepperProps) {
  const [own] = splitProps(props, ["label", "steps", "current", "onCurrentChange", "vertical"]);
  const attrs = root(props, ["label", "steps", "current", "onCurrentChange", "vertical"], "kit-steps");
  const at = () => own.steps.findIndex(step => step.id === own.current);
  return <ol aria-label={own.label} {...attrs} data-vertical={own.vertical || undefined}>
    <Each of={own.steps} by={step => step.id}>{(step, index) => {
      const words = () => <span>{step().label}<Show when={step().note}><small>{step().note}</small></Show></span>;
      return <li data-done={index() < at() || undefined} aria-current={index() === at() ? "step" : undefined}>
        <Show when={own.onCurrentChange && index() < at()} fallback={<span class="kit-step-head">{words()}</span>}>
          <button type="button" class="kit-step-head" onClick={() => own.onCurrentChange?.(step().id)}>{words()}</button></Show></li>;
    }}</Each></ol>;
}
