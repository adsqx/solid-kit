import { all } from "../page/read.js";
import { options } from "../page/data.js";
export default { count: 50, shows: row => row.text + options.map(item => item.label).join(""), reads: node => all(node, "[role=option]") };
