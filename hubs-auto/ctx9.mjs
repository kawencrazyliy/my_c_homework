import fs from "node:fs";
const h = fs.readFileSync("quiz-work-frame.html","utf8");
let i = h.indexOf('id="question676256"');
console.log("=== FILL 21 ===");
console.log(h.slice(i-100, i+3800).replace(/\s+/g,' '));
i = h.indexOf('id="question676250"');
console.log("\n=== MULTI 15 ===");
console.log(h.slice(i-100, i+2200).replace(/\s+/g,' '));
