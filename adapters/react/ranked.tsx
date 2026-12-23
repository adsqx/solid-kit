/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { Each } from "./each";
import { Table, type TableProps } from "./data";
import type { Slot } from "./presentation";

export type RankedTableProps<T> = Omit<TableProps, "children"> & {
  of: readonly T[]; by: (item: T) => string | number; fallback?: Slot; children: (item: T, index: number) => Slot;
};
/** React owns row order and restores focus after committing moves. Never move React nodes manually. */
export function RankedTable<T>({ of, by, children, fallback, ...rest }: RankedTableProps<T>) {
  return <Table {...rest} data-ranked={rest.stack ? undefined : ""}>
    <Each of={of} by={by} fallback={fallback}>{children}</Each>
  </Table>;
}
