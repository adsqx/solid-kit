/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { part, type Part } from "./presentation";
import "../../src/steps.css";

export type Step = { id: string; label: string; note?: string | undefined };
export type StepperProps = Omit<Part<HTMLOListElement>, "children"> & {
  label: string; steps: readonly Step[]; /** Id of the step one is on. */ current: string;
  /** Given: the steps before the current one are buttons that go back. */ onCurrentChange?: ((id: string) => void) | undefined; vertical?: boolean | undefined;
};
export function Stepper({ label, steps, current, onCurrentChange, vertical, ...rest }: StepperProps) {
  const at = steps.findIndex(step => step.id === current);
  return <ol aria-label={label} {...part("kit-steps", rest)} data-vertical={vertical || undefined}>{steps.map((step, index) => {
    const words = <span>{step.label}{step.note && <small>{step.note}</small>}</span>;
    return <li key={step.id} data-done={index < at || undefined} aria-current={index === at ? "step" : undefined}>
      {onCurrentChange && index < at ? <button type="button" className="kit-step-head" onClick={() => onCurrentChange(step.id)}>{words}</button> : <span className="kit-step-head">{words}</span>}</li>;
  })}</ol>;
}
