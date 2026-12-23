import { words } from "../page/data.js";
export default { count: 200, items: "article,[data-slot=message]", shows: row => row.name + row.note + row.text + "." + words };
