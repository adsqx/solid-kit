import { For, splitProps } from "solid-js";
import { Table } from "@adsq/solid-kit";

// Keep the 0.2 row placement strategy under the exact same UI and ledger.
export const sortRows = undefined;
export function RankedTable(props) {
  const [list, rest] = splitProps(props, ["of", "by", "children"]);
  return <Table {...rest}>
    <For each={list.of}>{item => list.children(() => item)}</For>
  </Table>;
}
