import { all } from "../page/read.js";
import { few, labelOf } from "../page/data.js";
export default {
  count: 200, shows: row => few.map(tab => tab.label).join("") + labelOf(row.pick) + labelOf(row.pick) + ":" + row.text,
  reads: node => all(node, "[role=tab]") + all(node, "[role=tab][aria-selected=true]") + all(node, "[role=tabpanel]:not([hidden])"),
};
