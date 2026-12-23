import { Show, createSignal, onMount } from "solid-js";
import { words } from "../page/data.js";
export default (props: { row: any }) => {
  const [open, set] = createSignal(false);
  return <><button type="button" class="button" onClick={() => set(true)}>{props.row.text}</button><Show when={open()}>{(() => {
    let dialog!: HTMLDialogElement;
    onMount(() => dialog.showModal());
    return <dialog class="dialog" ref={dialog} aria-labelledby="dialog-title"><header><div><h2 id="dialog-title">{props.row.about}</h2><p>{props.row.note}</p></div><button type="button" class="button" onClick={() => set(false)}>Close</button></header><div>{words}</div></dialog>;
  })()}</Show></>;
};
