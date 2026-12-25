//# table
import { createSolidTable, flexRender, getCoreRowModel, getPaginationRowModel, getSortedRowModel, type ColumnDef } from "@tanstack/solid-table";
import { For, createSignal } from "solid-js";
type Row = { id: string; name: string; price: number };
const rows: Row[] = [{ id: "a", name: "Atlas", price: 12 }, { id: "b", name: "Beacon", price: 7 }, { id: "c", name: "Cedar", price: 31 }];
const columns: ColumnDef<Row>[] = [{ accessorKey: "name", header: "Name" }, { accessorKey: "price", header: "Price" }];
export default () => {
  const [sorting, setSorting] = createSignal<{ id: string; desc: boolean }[]>([]), [selection, setSelection] = createSignal<Record<string, boolean>>({});
  const table = createSolidTable({ data: rows, columns, getRowId: row => row.id, state: { get sorting() { return sorting(); }, get rowSelection() { return selection(); } }, onSortingChange: setSorting, onRowSelectionChange: setSelection,
    getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getPaginationRowModel: getPaginationRowModel(), initialState: { pagination: { pageSize: 10 } } });
  return <div><table aria-label="Products"><thead><tr><th><input type="checkbox" aria-label="Select all" checked={table.getIsAllRowsSelected()} onChange={table.getToggleAllRowsSelectedHandler()}/></th>
    <For each={table.getHeaderGroups()[0]!.headers}>{header => <th aria-sort={header.column.getIsSorted() === "asc" ? "ascending" : header.column.getIsSorted() ? "descending" : undefined}><button onClick={header.column.getToggleSortingHandler()}>{flexRender(header.column.columnDef.header, header.getContext())}</button></th>}</For></tr></thead>
    <tbody><For each={table.getRowModel().rows}>{row => <tr><td><input type="checkbox" aria-label={"Select " + row.id} checked={row.getIsSelected()} onChange={row.getToggleSelectedHandler()}/></td><For each={row.getVisibleCells()}>{cell => <td>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>}</For></tr>}</For></tbody></table>
    <nav aria-label="Pages"><button disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}>‹</button><span>{table.getState().pagination.pageIndex + 1} / {table.getPageCount()}</span><button disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}>›</button></nav></div>;
};
