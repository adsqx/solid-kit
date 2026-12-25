// A block of code with a button that copies it.
import { Show, createSignal, onCleanup } from "solid-js";
import { KitButton } from "./button";
import { CheckIcon, CopyIcon } from "./icons";
import { dress, once, root, type Part, type Slot } from "./presentation";
import "./code.css";

/** Code, JSON or terminal output with a button that copies it. Give coloured markup as children and the plain text as `text`. */
export function CodeBlock(props: Omit<Part<HTMLElement>, "title"> & { title?: Slot; text?: string | undefined; copyLabel?: string | undefined; /** Line numbers. */ lines?: boolean | undefined; parts?: { code?: Part<HTMLElement> | undefined } | undefined }) {
  const attrs = root(props, ["title", "text", "copyLabel", "lines", "children", "parts"], "kit-code-block"), [copied, setCopied] = createSignal(false), content = once(props, "children");
  const plain = () => { const all = props.text ?? content(); return typeof all === "string" ? all : undefined; };
  let code!: HTMLElement, timer = 0;
  onCleanup(() => clearTimeout(timer));
  const copy = async () => {
    // Without a permission or https the words are at least selected, ready for the keys that copy.
    try { await navigator.clipboard.writeText(plain() ?? code.textContent ?? ""); } catch { getSelection()?.selectAllChildren(code); return; }
    setCopied(true); clearTimeout(timer); timer = window.setTimeout(() => setCopied(false), 1600);
  };
  return <figure {...attrs}><figcaption><span>{props.title}</span><KitButton look="icon" aria-label={props.copyLabel ?? "Copy"} onClick={copy}><Show when={copied()} fallback={<CopyIcon/>}><CheckIcon/></Show></KitButton></figcaption>
    <pre tabindex="0" data-lines={props.lines || undefined}>{dress(<code ref={code}><Show when={props.lines && plain() !== undefined} fallback={content() ?? props.text}>{plain()!.split("\n").map(line => <span>{line + "\n"}</span>)}</Show></code>, props, "code")}</pre></figure>;
}
