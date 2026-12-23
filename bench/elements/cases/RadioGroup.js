import { few } from "../page/data.js";
export default {
  count: 200, shows: row => few.map(option => option.label).join("") + ":" + row.pick,
  reads: node => node.textContent + ":" + node.querySelector("input:checked,[aria-checked=true]").value,
};
