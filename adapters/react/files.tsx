/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useState } from "react";
import { sortFiles, type Rejected } from "../../src/files-model";
import { part, type Part, type Slot } from "./presentation";
import "../../src/files.css";

export type { Rejected } from "../../src/files-model";
export type FileDropProps = Omit<Part<HTMLLabelElement>, "children"> & {
  label: string; onFiles?: ((files: File[]) => void) | undefined; onReject?: ((files: Rejected[]) => void) | undefined;
  /** Once for each drop and each choice, with what gets in and what does not. */ onChoose?: ((all: { files: File[]; rejected: Rejected[] }) => void) | undefined;
  /** As on an input: ".pdf,image/*". */ accept?: string | undefined; multiple?: boolean | undefined; /** Bytes. */ maxSize?: number | undefined;
  disabled?: boolean | undefined; name?: string | undefined; /** Under the name: what may be sent. */ hint?: Slot; children?: Slot;
};
export function FileDrop({ label, onFiles, onReject, onChoose, accept, multiple, maxSize, disabled, name, hint, children, onDragOver, onDragLeave, onDrop, ...rest }: FileDropProps) {
  const [over, setOver] = useState(false);
  const take = (files: Iterable<File>) => {
    const sorted = sortFiles(files, { accept, multiple, maxSize });
    if (sorted.rejected.length) onReject?.(sorted.rejected);
    if (sorted.taken.length) onFiles?.(sorted.taken);
    if (sorted.rejected.length + sorted.taken.length) onChoose?.({ files: sorted.taken, rejected: sorted.rejected });
  };
  return <label {...part("kit-file-drop", rest)} data-over={over || undefined}
    onDragOver={event => { onDragOver?.(event); if (disabled || !event.dataTransfer.types.includes("Files")) return; event.preventDefault(); event.dataTransfer.dropEffect = "copy"; setOver(true); }}
    onDragLeave={event => { onDragLeave?.(event); if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) setOver(false); }}
    onDrop={event => { onDrop?.(event); setOver(false); if (event.defaultPrevented) return; event.preventDefault(); if (!disabled) take(event.dataTransfer.files); }}>
    <input type="file" aria-label={label} accept={accept} multiple={multiple} disabled={disabled} name={name}
      onChange={event => { take(event.currentTarget.files ?? []); if (!name) event.currentTarget.value = ""; }}/>
    {children ?? <><strong>{label}</strong><span>{hint ?? "Drop files here or press to choose"}</span></>}
  </label>;
}
