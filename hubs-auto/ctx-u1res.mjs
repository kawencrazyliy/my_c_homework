import fs from "node:fs";
for (const f of ["quiz-582277-result.html","quiz-582277-result.png"]) {
  console.log(f, fs.existsSync(f), fs.existsSync(f)? fs.statSync(f).size : 0);
}
const h = fs.readFileSync("quiz-582277-result.html","utf8");
console.log("has 我的答案:", h.includes("我的答案"), "| 92.5:", h.includes("92.5"), "| iframe count:", (h.match(/<iframe/g)||[]).length);
