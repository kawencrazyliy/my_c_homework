import fs from "node:fs";
const h = fs.readFileSync("vocab-exercise-frame.html","utf8");
const txt = h.replace(/<script[\s\S]*?<\/script>/g," ").replace(/<style[\s\S]*?<\/style>/g," ").replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim();
console.log(txt.slice(0, 2500));
console.log("\n--- keyword check:", "提交", (h.match(/提交/g)||[]).length, "| 暂时保存", (h.match(/暂时保存/g)||[]).length, "| answer", (h.match(/answer/gi)||[]).length);
