import { typed } from "../page/read.js";
import { labelOf } from "../page/data.js";
export default { count: 200, shows: row => row.name + labelOf(row.pick), reads: typed, opens: { trigger: "input", by: "press", closes: "escape", shows: () => "Never" } };
