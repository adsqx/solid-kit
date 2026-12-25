// ?page=bank&skin=elegant&theme=light. A page and a skin are fetched only when they are asked for.
import { lazy } from "solid-js";
import { render } from "solid-js/web";
import "../src/tokens.css";
import "./templates.css";
const ask = new URLSearchParams(location.search), skin = ask.get("skin") ?? "elegant", page = ask.get("page") ?? "bank";
const pages = import.meta.glob<{ default: () => import("solid-js").JSX.Element }>(["./*.tsx", "!./main.tsx", "!./kit.tsx"]), skins = import.meta.glob("../src/skins/*.css");
document.documentElement.dataset["theme"] = ask.get("theme") ?? "light";
if (skin !== "default") { document.documentElement.dataset["skin"] = skin; await skins[`../src/skins/${skin}.css`]?.(); }
const Page = lazy(pages[`./${page}.tsx`]!);
render(() => <Page/>, document.getElementById("app")!);
