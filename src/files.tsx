// A place to drop files on, or to press and choose them. The input inside is the native one, so keys and forms work.
import { createSignal, splitProps, type JSX } from "#solid";
import { sortFiles, type Rejected } from "./files-model";
import { invoke, root, type Part, type Slot } from "./presentation";
import "./files.css";

export type { Rejected } from "./files-model";
export type FileDropProps = Omit<Part<HTMLLabelElement>, "children"> & {
  label: string; onFiles?: ((files: File[]) => void) | undefined; onReject?: ((files: Rejected[]) => void) | undefined;
  /** Once for each drop and each choice, with what gets in and what does not. */ onChoose?: ((all: { files: File[]; rejected: Rejected[] }) => void) | undefined;
  /** As on an input: ".pdf,image/*". */ accept?: string | undefined; multiple?: boolean | undefined; /** Bytes. */ maxSize?: number | undefined;
  disabled?: boolean | undefined; name?: string | undefined; /** Under the name: what may be sent. */ hint?: Slot; children?: Slot;
};
export function FileDrop(props: FileDropProps) {
  const [own] = splitProps(props, ["label", "onFiles", "onReject", "onChoose", "accept", "multiple", "maxSize", "disabled", "name", "hint", "children", "onDragOver", "onDragLeave", "onDrop"]);
  const attrs = root(props, ["label", "onFiles", "onReject", "onChoose", "accept", "multiple", "maxSize", "disabled", "name", "hint", "children", "onDragOver", "onDragLeave", "onDrop"], "kit-file-drop");
  const [over, setOver] = createSignal(false);
  const take = (files: Iterable<File>) => {
    const sorted = sortFiles(files, own);
    if (sorted.rejected.length) own.onReject?.(sorted.rejected);
    if (sorted.taken.length) own.onFiles?.(sorted.taken);
    if (sorted.rejected.length + sorted.taken.length) own.onChoose?.({ files: sorted.taken, rejected: sorted.rejected });
  };
  return <label {...attrs} data-over={over() || undefined}
    onDragOver={(event: DragEvent & { currentTarget: HTMLLabelElement; target: Element }) => { invoke(own.onDragOver as JSX.EventHandlerUnion<HTMLLabelElement, DragEvent>, event); if (own.disabled || !event.dataTransfer?.types.includes("Files")) return; event.preventDefault(); event.dataTransfer.dropEffect = "copy"; setOver(true); }}
    onDragLeave={(event: DragEvent & { currentTarget: HTMLLabelElement; target: Element }) => { invoke(own.onDragLeave as JSX.EventHandlerUnion<HTMLLabelElement, DragEvent>, event); if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) setOver(false); }}
    onDrop={(event: DragEvent & { currentTarget: HTMLLabelElement; target: Element }) => { invoke(own.onDrop as JSX.EventHandlerUnion<HTMLLabelElement, DragEvent>, event); setOver(false); if (event.defaultPrevented) return; event.preventDefault(); if (!own.disabled && event.dataTransfer) take(event.dataTransfer.files); }}>
    <input type="file" aria-label={own.label} accept={own.accept} multiple={own.multiple} disabled={own.disabled} name={own.name}
      onChange={event => { take(event.currentTarget.files ?? []); if (!own.name) event.currentTarget.value = ""; }}/>
    {own.children ?? <><strong>{own.label}</strong><span>{own.hint ?? "Drop files here or press to choose"}</span></>}
  </label>;
}
