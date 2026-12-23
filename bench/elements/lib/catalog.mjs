// What there is to measure: the files in cases/. <Element>.<arm>.tsx is a case, <Element>.js says what is the same in every arm.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { here } from "./deps.mjs";
import { tell } from "./ndjson.mjs";

export const arms = ["kit", "shadcn", "solidui", "html"];
const known = new Map();
for (const file of readdirSync(join(here, "cases")).sort()) {
  const [, element, arm] = /^(\w+)\.(\w+)\.tsx$/.exec(file) ?? [];
  if (!element) continue;
  if (!arms.includes(arm)) throw new Error(`cases/${file}: there is no arm "${arm}"`);
  known.set(element, [...known.get(element) ?? [], arm]);
}

/** [{ element, arms, about }], in the order asked for. */
export async function catalog(only, wanted) {
  const strange = [...only.filter(name => !known.has(name)), ...wanted.filter(name => !arms.includes(name))];
  if (strange.length) { tell(`Unknown: ${strange.join(", ")}\nElements: ${[...known.keys()].join(", ")}\nArms: ${arms.join(", ")}`); process.exit(2); }
  const chosen = [];
  for (const element of only.length ? only : known.keys()) {
    const has = arms.filter(arm => known.get(element).includes(arm) && (!wanted.length || wanted.includes(arm)));
    const about = join(here, "cases", element + ".js");
    if (has.length) chosen.push({ element, arms: has, about: existsSync(about) ? (await import(about)).default : {} });
  }
  return chosen;
}
