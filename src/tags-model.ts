// What TagsInput makes of typed or pasted text: split at commas, semicolons and line breaks, trimmed, once each.
export function addTags(tags: readonly string[], text: string, options: { max?: number | undefined; accept?: ((tag: string) => boolean) | undefined } = {}) {
  const next = [...tags], left: string[] = [], seen = new Set(tags.map(tag => tag.toLocaleLowerCase()));
  for (const tag of text.split(/[,;\n\t]+/).map(part => part.trim()).filter(Boolean)) {
    const key = tag.toLocaleLowerCase();
    if (seen.has(key)) continue;
    if (next.length >= (options.max ?? Infinity) || options.accept?.(tag) === false) { left.push(tag); continue; }
    seen.add(key); next.push(tag);
  }
  return { tags: next, changed: next.length !== tags.length, /** What did not get in, to stay in the input. */ left: left.join(", ") };
}
