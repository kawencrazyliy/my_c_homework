import fs from "node:fs";
const h = fs.readFileSync("icourse-learn.html", "utf8");
const i = h.indexOf("源课程内容");
console.log("LEN", h.length, "IDX", i);
console.log(h.slice(i - 1500, i + 500).replace(/\s+/g, " ").slice(0, 2500));
const j = h.indexOf("lessonBox");
console.log("\n=== lessonBox ===");
console.log(h.slice(j - 800, j + 3000).replace(/\s+/g, " ").slice(0, 3500));
