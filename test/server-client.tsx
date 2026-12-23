import { hydrate } from "solid-js/web";
import "../src/tokens.css";
import { undressed } from "./parts";
import { App } from "./server-app";
const app = document.getElementById("app")!, count = () => app.querySelectorAll(":not(.kit-calendar *)").length, before = count(), hostile = [app.querySelector("#hostile h3")?.getAttribute("title"), document.querySelectorAll("img[src=x]").length], dressed = undressed("mine", false), first = app.querySelector("[data-block=Card] .kit-card");
hydrate(() => <App/>, app);
Object.assign(window, { taken: { before, after: count(), hostile, dressed: [...dressed, ...undressed("mine", false)], same: first === app.querySelector("[data-block=Card] .kit-card") } });
