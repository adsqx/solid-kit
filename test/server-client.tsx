import { hydrate } from "solid-js/web";
import "../src/tokens.css";
import { App } from "./server-app";
const app = document.getElementById("app")!, before = app.querySelectorAll("*").length, first = app.querySelector("[data-block=Card] .kit-card");
hydrate(() => <App/>, app);
Object.assign(window, { taken: { before, after: app.querySelectorAll("*").length, same: first === app.querySelector("[data-block=Card] .kit-card") } });
