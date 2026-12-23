import { Show, createSignal } from "solid-js";
export default (props: { row: any }) => {
  const [open, set] = createSignal(false);
  return <span class="over short" onPointerOver={() => set(true)} onPointerOut={() => set(false)} onKeyDown={event => { if (event.key === "Escape") set(false); }}><button type="button" class="button">{props.row.text}</button>
    <Show when={open()}><span class="panel" role="tooltip">{props.row.about}</span></Show></span>;
};
