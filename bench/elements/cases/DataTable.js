import table from "./Table.js";
// One table of 1000 rows in a box 600 px high; an update changes 100 records, wherever they are.
export default { ...table, count: 1000, items: "tbody tr:not([aria-hidden])" };
