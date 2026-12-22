import fs from "node:fs";
const b = fs.readFileSync("submit-log4.txt");
let t = b.toString("utf16le").replace(/^\uFEFF/, "");
const parts = t.split(/===== (\d+) =====/).slice(1);
for (let i = 0; i < parts.length; i += 2) {
  const c = parts[i], body = parts[i + 1] || "";
  const mDone = [...body.matchAll(/已完成/g)].length;
  const mScore = [...body.matchAll(/本次成绩[^\s]*/g)].map(x => x[0]).slice(0, 2).join(",");
  const errs = (body.match(/Error[^\n]*|NO WORK FRAME|VERIFY CODE[^\n]*/g) || []).slice(0, 2);
  console.log(c, "done#", mDone, "score:", mScore, "issue:", errs.join("|") || "-");
}
console.log("--- runner tail ---");
const v = fs.readFileSync("video-run-log.txt", "utf8").split(/\r?\n/).filter(Boolean);
console.log(v.slice(-4).join("\n"));
