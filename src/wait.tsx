// Being read, and nothing to show. Their own file: a table shows both without the rest of values.
import { Show, mergeProps, splitProps } from "solid-js";
import { cls, root, type Part, type Slot } from "./presentation";
import "./wait.css";

export function Empty(props: Omit<Part<HTMLDivElement>, "title"> & { title: Slot; icon?: Slot }) {
  const attrs = root(props, ["title", "icon", "children"], "kit-empty");
  return <div {...attrs}>{props.icon}<strong>{props.title}</strong>{props.children}</div>;
}

/** Dotted bar with a passing light while something is read. */
export function Wait(props: Part<HTMLDivElement> & { label?: string | undefined }) {
  const [own, rest] = splitProps(props, ["label", "children"]);
  const attrs = mergeProps(rest, { get class() { return cls(own.label ? "kit-waiting" : "kit-wait", rest.class); } });
  return <Show when={own.label} fallback={<div aria-hidden="true" {...attrs}/>}>
    <div role="status" {...attrs}><div class="kit-wait" aria-hidden="true"/><span>{own.label}</span></div>
  </Show>;
}
