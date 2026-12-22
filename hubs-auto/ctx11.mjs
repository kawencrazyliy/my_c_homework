import fs from "node:fs";
const h = fs.readFileSync("quiz-work-frame.html","utf8");
for (const kw of ["未达到及格线", "重做", "passScore", "retake", "repeat", "maxCommit", "commitTimes", "允许", "提交次数", "剩余"]) {
  let i = -1, n = 0;
  while ((i = h.indexOf(kw, i+1)) >= 0 && n < 3) { console.log("\n###", kw, "\n", h.slice(Math.max(0,i-200), i+150).replace(/\s+/g," ")); n++; }
}
