/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { part, type Part, type Slot } from "./presentation";
import "../../src/wait.css";

type Box = Part<HTMLDivElement>;

export function Empty({ title, icon, children, ...rest }: Omit<Box, "title"> & { title: Slot; icon?: Slot }) {
  return <div {...part("kit-empty", rest)}>{icon}<strong>{title}</strong>{children}</div>;
}
export function Wait({ label, ...rest }: Omit<Box, "children"> & { label?: string | undefined }) {
  return label ? <div role="status" {...part("kit-waiting", rest)}><div className="kit-wait" aria-hidden="true"/><span>{label}</span></div>
    : <div aria-hidden="true" {...part("kit-wait", rest)}/>;
}
