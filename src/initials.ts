/** "Noor Haddad" is NH, "Atlas" is At. */
export function initials(name: string) {
  const words = name.trim().split(/\s+/);
  return words.length > 1 ? Array.from(words[0]!)[0]! + Array.from(words.at(-1)!)[0]! : Array.from(name.trim()).slice(0, 2).join("");
}
