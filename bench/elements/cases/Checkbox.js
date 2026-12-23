import { checked } from "../page/read.js";
export default { shows: row => row.text + (row.on ? " on" : " off"), reads: node => node.textContent + checked(node) };
