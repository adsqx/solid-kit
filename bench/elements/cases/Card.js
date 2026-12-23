import { words } from "../page/data.js";
export default { count: 200, shows: row => row.name + row.note + row.text + words + row.change };
