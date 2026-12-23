import { all } from "../page/read.js";
import { words } from "../page/data.js";
export default { count: 200, shows: row => row.text + words + "SecondThird", reads: node => all(node, "summary,h3,details[open]>div,[role=region]") };
