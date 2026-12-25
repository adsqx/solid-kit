// Which of the dropped or chosen files get in. The browser's own `accept` does not hold for a drop, so it is checked here.
export type FileRules = { accept?: string | undefined; multiple?: boolean | undefined; maxSize?: number | undefined };
export type Rejected = { file: File; why: "type" | "size" | "count" };
export function accepts(file: { name: string; type: string }, accept: string | undefined) {
  const list = accept?.split(",").map(one => one.trim().toLowerCase()).filter(Boolean) ?? [];
  const name = file.name.toLowerCase(), type = file.type.toLowerCase();
  return !list.length || list.some(one => one.startsWith(".") ? name.endsWith(one) : one.endsWith("/*") ? type.startsWith(one.slice(0, -1)) : type === one);
}
export function sortFiles(files: Iterable<File>, rules: FileRules) {
  const taken: File[] = [], rejected: Rejected[] = [];
  for (const file of files) {
    if (!accepts(file, rules.accept)) rejected.push({ file, why: "type" });
    else if (file.size > (rules.maxSize ?? Infinity)) rejected.push({ file, why: "size" });
    else if (taken.length && !rules.multiple) rejected.push({ file, why: "count" });
    else taken.push(file);
  }
  return { taken, rejected };
}
