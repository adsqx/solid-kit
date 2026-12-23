import { typed } from "../page/read.js";
export default { count: 200, shows: row => row.name + row.text, reads: typed };
