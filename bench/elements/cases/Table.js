// An instance is a row: one table of 200 rows and 4 columns.
export default { count: 200, items: "tbody tr", shows: row => row.name + row.value + row.change + row.note };
