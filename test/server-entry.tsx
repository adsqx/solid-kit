import { generateHydrationScript, renderToString } from "solid-js/web";
import { windows } from "./catalog";
import { App } from "./server-app";
/** Windows that are open from the start: a server may render them, a browser then shows them. */
export const open = () => Object.entries(windows).map(([name, make]) => renderToString(() => make({ class: "own", style: {}, "data-own": "yes" }, slot => <i>{name + "." + slot}</i>)));
export const page = () => ({ app: renderToString(() => <App/>), head: generateHydrationScript() });
