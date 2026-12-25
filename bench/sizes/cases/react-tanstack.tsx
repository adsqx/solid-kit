//# table
import { useState } from "react";
import { flexRender, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable, type ColumnDef, type SortingState } from "@tanstack/react-table";
type Row = { id: string; name: string; price: number };
const rows: Row[] = [{ id: "a", name: "Atlas", price: 12 }, { id: "b", name: "Beacon", price: 7 }, { id: "c", name: "Cedar", price: 31 }];
const columns: ColumnDef<Row>[] = [{ accessorKey: "name", header: "Name" }, { accessorKey: "price", header: "Price" }];
export default () => {
  const [sorting, setSorting] = useState<SortingState>([]), [rowSelection, setSelection] = useState({});
  const table = useReactTable({ data: rows, columns, getRowId: row => row.id, state: { sorting, rowSelection }, onSortingChange: setSorting, onRowSelectionChange: setSelection,
    getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getPaginationRowModel: getPaginationRowModel(), initialState: { pagination: { pageIndex: 0, pageSize: 10 } } });
  return <div><table aria-label="Products"><thead><tr><th><input type="checkbox" aria-label="Select all" checked={table.getIsAllRowsSelected()} onChange={table.getToggleAllRowsSelectedHandler()}/></th>
    {table.getHeaderGroups()[0]!.headers.map(header => <th key={header.id} aria-sort={header.column.getIsSorted() === "asc" ? "ascending" : header.column.getIsSorted() ? "descending" : undefined}><button onClick={header.column.getToggleSortingHandler()}>{flexRender(header.column.columnDef.header, header.getContext())}</button></th>)}</tr></thead>
    <tbody>{table.getRowModel().rows.map(row => <tr key={row.id}><td><input type="checkbox" aria-label={"Select " + row.id} checked={row.getIsSelected()} onChange={row.getToggleSelectedHandler()}/></td>{row.getVisibleCells().map(cell => <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}</tr>)}</tbody></table>
    <nav aria-label="Pages"><button disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}>‹</button><span>{table.getState().pagination.pageIndex + 1} / {table.getPageCount()}</span><button disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}>›</button></nav></div>;
};
