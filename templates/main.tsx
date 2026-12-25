// ?page=bank&skin=elegant&theme=light, and &tint=magenta for fintech. A page and a skin are fetched only when they are asked for. &bar=0 hides the choices below the page.
import { For, lazy, type JSX } from "solid-js";
import { render } from "solid-js/web";
import "../src/tokens.css";
import "./templates.css";
import { SelectField } from "../src/index";

const ask = new URLSearchParams(location.search), chosen = { page: ask.get("page") ?? "bank", skin: ask.get("skin") ?? "elegant", theme: ask.get("theme") ?? "light" };
const pages = import.meta.glob<{ default: () => JSX.Element }>(["./*.tsx", "!./main.tsx", "!./kit.tsx"]), skins = import.meta.glob("../src/skins/*.css");
const names = (files: object) => Object.keys(files).map(path => path.split("/").at(-1)!.replace(/\.\w+$/, "")), pick = (names: string[], name: string) => names.includes(name) ? name : names[0]!;
const choices = { page: names(pages), skin: ["default", ...names(skins)], theme: ["light", "dark"] };
for (const key of ["page", "skin", "theme"] as const) chosen[key] = pick(choices[key], chosen[key]);
document.documentElement.dataset["theme"] = chosen.theme;
if (ask.get("tint")) document.documentElement.dataset["tint"] = ask.get("tint")!;
if (chosen.skin !== "default") { document.documentElement.dataset["skin"] = chosen.skin; await skins[`../src/skins/${chosen.skin}.css`]!(); }
document.title = `${chosen.page} · ${chosen.skin} · Kit templates`;
const Page = lazy(pages[`./${chosen.page}.tsx`]!), go = (key: string, value: string) => location.search = String(new URLSearchParams({ ...chosen, [key]: value }));
render(() => <><Page/>{ask.get("bar") !== "0" && <nav class="t-bar" aria-label="Template"><For each={["page", "skin", "theme"] as const}>{key =>
  <SelectField label={key} value={chosen[key]} onChange={event => go(key, event.currentTarget.value)}><For each={choices[key]}>{name => <option value={name}>{name}</option>}</For></SelectField>}</For></nav>}</>, document.getElementById("app")!);
