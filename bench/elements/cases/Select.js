import { labelOf } from "../page/data.js";
export default { count: 200, shows: row => row.name + labelOf(row.pick), opens: { trigger: "button", by: "press", closes: "escape", shows: () => "Never" } };
