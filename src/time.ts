// Dates in the language of the page. Intl objects are slow to make: one set per language.
/** The language to write dates in: the one asked for, else the nearest `lang` around the element, else the browser's own. */
export function localeOf(asked?: string, near?: Element | null): string | undefined {
  try { return Intl.getCanonicalLocales(asked || (near?.closest<HTMLElement>("[lang]") ?? document.documentElement).lang)[0]; }
  catch { return undefined; }  // no lang, no page, or a slip such as "en_US"
}
const made = new Map<string | undefined, ReturnType<typeof make>>();
function make(lang: string | undefined) {
  const times = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(lang, options), hm = { hour: "2-digit", minute: "2-digit" } as const;
  return { minute: times(hm), day: times({ day: "numeric", month: "short" }), moment: times({ day: "numeric", month: "short", ...hm }) };
}
export function stamps(asked?: string, near?: Element | null) {
  const lang = localeOf(asked, near);
  let set = made.get(lang);
  if (!set) made.set(lang, set = make(lang));
  return set;
}
