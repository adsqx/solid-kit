import { createSignal } from "solid-js";
import { Dialog, KitButton } from "@adsq/solid-kit";
import { words } from "../page/data.js";
export default (props: { row: any }) => {
  const [open, set] = createSignal(false);
  return <><KitButton onClick={() => set(true)}>{props.row.text}</KitButton><Dialog open={open()} onClose={() => set(false)} closeLabel="Close" title={props.row.about} description={props.row.note}>{words}</Dialog></>;
};
