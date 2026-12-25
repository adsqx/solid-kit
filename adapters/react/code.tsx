/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useLayoutEffect, useRef, useState } from "react";
import { KitButton } from "./button";
import { CheckIcon, CopyIcon } from "./icons";
import { part, useElement, type Part, type Slot } from "./presentation";
import "../../src/code.css";

export function CodeBlock(props: Omit<Part<HTMLElement>, "title"> & { title?: Slot; text?: string | undefined; copyLabel?: string | undefined; /** Line numbers. */ lines?: boolean | undefined; parts?: { code?: Part<HTMLElement> | undefined } | undefined }) {
  const { title, text, copyLabel = "Copy", lines, children, parts, ...rest } = props;
  const [copied, setCopied] = useState(false), [code, connect] = useElement(parts?.code?.ref), timer = useRef(0);
  const plain = text ?? (typeof children === "string" ? children : undefined);
  useLayoutEffect(() => () => window.clearTimeout(timer.current), []);
  async function copy() {
    try { await navigator.clipboard.writeText(plain ?? code.current?.textContent ?? ""); }
    catch { if (code.current) getSelection()?.selectAllChildren(code.current); return; }
    if (!code.current) return;
    setCopied(true); window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  }
  return <figure {...part("kit-code-block", rest)}><figcaption><span>{title}</span>
    <KitButton look="icon" aria-label={copyLabel} onClick={copy}>{copied ? <CheckIcon/> : <CopyIcon/>}</KitButton></figcaption>
    <pre tabIndex={0} data-lines={lines || undefined}><code {...parts?.code} ref={connect}>
      {lines && plain !== undefined ? plain.split("\n").map((line, i) => <span key={i}>{line + "\n"}</span>) : children ?? text}
    </code></pre></figure>;
}
