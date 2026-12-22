import fs from "node:fs";
const h = fs.readFileSync("quiz-work-frame.html","utf8");
console.log([...h.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m=>m[1]).join("\n"));
console.log("---- answer inputs sample ----");
const blocks = h.split('<div class="singleQuesId"').slice(1);
for (const b of blocks.slice(0,1)) {
  console.log([...b.matchAll(/<(?:input|textarea)[^>]*>/g)].map(m=>m[0]).join("\n"));
}
// fill block input/textarea list
const fb = blocks.find(b => b.includes("【填空题】"));
console.log("---- FILL inputs ----");
console.log([...fb.matchAll(/<(?:input|textarea)[^>]*>/g)].map(m=>m[0].slice(0,250)).join("\n"));
