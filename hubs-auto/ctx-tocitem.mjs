import fs from "node:fs";
const t = fs.readFileSync("toc.html", "utf8");
const i = t.indexOf('id="cur582277"');
console.log(i >= 0 ? t.slice(i - 200, i + 700).replace(/\s+/g, " ") : "not found");
const j = t.indexOf('id="cur582283"');
console.log("--- 582283 ---");
console.log(j >= 0 ? t.slice(j - 200, j + 500).replace(/\s+/g, " ") : "not found");
