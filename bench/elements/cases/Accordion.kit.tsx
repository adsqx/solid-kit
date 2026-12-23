import { Accordion } from "@adsq/solid-kit";
import { words } from "../page/data.js";
export default (props: { row: any }) => <Accordion single items={[
  { id: "first" + props.row.id, get title() { return props.row.text; }, body: words, open: true },
  { id: "second" + props.row.id, title: "Second", body: words }, { id: "third" + props.row.id, title: "Third", body: words }]}/>;
