// Dates in the language of the page (<html lang>). Intl objects are slow to make: one set per language.
const made = new Map<string, ReturnType<typeof make>>();
function make(lang: string) {
  const times = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(lang || undefined, options), hm = { hour: "2-digit", minute: "2-digit" } as const;
  return { minute: times(hm), day: times({ day: "numeric", month: "short" }), moment: times({ day: "numeric", month: "short", ...hm }) };
}
export function stamps() {
  const lang = typeof document === "undefined" ? "" : document.documentElement.lang;
  let set = made.get(lang);
  if (!set) made.set(lang, set = make(lang));
  return set;
}
