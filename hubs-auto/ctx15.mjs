import fs from "node:fs";
const h = fs.readFileSync("work-582274.html","utf8");
for (const kw of ["确认提交", "btnSubmit", "btnSave", "确定"]) {
  let i = -1, n = 0;
  while ((i = h.indexOf(kw, i+1)) >= 0 && n < 2) { console.log("\n###", kw, "\n", h.slice(Math.max(0,i-400), i+250).replace(/\s+/g," ").slice(0,650)); n++; }
}
