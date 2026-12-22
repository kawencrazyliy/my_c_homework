import fs from "node:fs";
const h = fs.readFileSync("pdf-frame.html","utf8");
let i = h.indexOf("reading-record/save");
console.log("=== SAVE ===\n", h.slice(i-2500, i+600).replace(/\s+/g," "));
let j = h.indexOf("function finishJob");
console.log("\n=== finishJob ===\n", j >= 0 ? h.slice(j, j+900).replace(/\s+/g," ") : "not found");
