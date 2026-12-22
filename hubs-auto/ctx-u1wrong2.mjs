import fs from "node:fs";
const t = fs.readFileSync("quiz-582277-work.txt", "utf8").replace(/\r/g, "");
const lines = t.split("\n").map(s => s.trim()).filter(Boolean);
const idxs = lines.map((l,i)=> l==="0.0分" ? i : -1).filter(i=>i>=0);
console.log("zero-score count:", idxs.length);
for (const i of idxs) {
  console.log("======", lines.slice(Math.max(0,i-30), i+6).join(" | ").slice(-420));
}
