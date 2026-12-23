import { mount } from "svelte";
import App from "./App.svelte";
import "../shared/site.css";
import "./theme.css";
mount(App, { target: document.getElementById("app") });
