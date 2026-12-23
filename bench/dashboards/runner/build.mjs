import { copyFile } from "node:fs/promises";
for (const filename of ["runner/index.html","runner/replay.js","shared/data.js"]) {
  await copyFile(filename, "dist/" + filename.split("/").pop());
}
