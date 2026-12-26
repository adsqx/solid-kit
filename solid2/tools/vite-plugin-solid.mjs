// The tests say `vite-plugin-solid`. For Solid 2 that is its successor and the export condition of the kit.
import solid from "@solidjs/vite-plugin";
import { defaultClientConditions, defaultServerConditions } from "vite";

const conditions = { name: "solid-2", config: () => ({ resolve: { conditions: ["solid-2", ...defaultClientConditions] }, ssr: { resolve: { conditions: ["solid-2", ...defaultServerConditions] } } }) };
export default ({ hot, ...options } = {}) => [conditions, solid(options)];
