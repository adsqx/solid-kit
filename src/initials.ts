/** "Noor Haddad" is NH, "Atlas" is At. What comes after a comma tells about the name and is not of it: "Biscuit, a dog" is Bi. */
export function initials(name: string) {
  const words = (name.split(",")[0]!.trim() || name.trim()).split(/\s+/);
  return words.length > 1 ? Array.from(words[0]!)[0]! + Array.from(words.at(-1)!)[0]! : Array.from(words[0]!).slice(0, 2).join("");
}
