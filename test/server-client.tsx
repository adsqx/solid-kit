import { hydrate } from "solid-js/web";
import "../src/tokens.css";
import { App } from "./server-app";
const app = document.getElementById("app")!, count = () => app.querySelectorAll(":not(.kit-calendar *)").length, before = count(), first = app.querySelector("[data-block=Card] .kit-card");
hydrate(() => <App/>, app);
Object.assign(window, { taken: { before, after: count(), same: first === app.querySelector("[data-block=Card] .kit-card") } });
