import { gzipSync } from "node:zlib";
import { bundle } from "./build.mjs";

const results = [];
for (const blocks of ["KitButton", "Card, Badge, Stat", "Select", "DataTable", "LineChart", "*"]) {
  const outputs = await bundle(`export ${blocks === "*" ? "*" : "{ " + blocks + " }"} from "./index";`, {
    format: "esm", minify: true, external: ["react", "react-dom"],
  });
  const bytes = ext => gzipSync(outputs.find(file => file.path.endsWith(ext)).contents, { level: 9 }).length;
  results.push({ blocks, "JS bytes (gzip)": bytes(".js"), "CSS bytes (gzip)": bytes(".css") });
}
console.table(results);
