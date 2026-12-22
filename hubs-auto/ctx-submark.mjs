import fs from "node:fs";
const h = fs.readFileSync("quiz-582277.html", "utf8");
for (const pat of [/btnSubmit[^>]*>[^<]{0,20}/g, /确认提交/g, /workpop/g, /popok/g, /submitCheckTimes/g, /workBtnIndex/g]) {
  const ms = h.match(pat);
  console.log(pat.source, "=>", ms ? [...new Set(ms)].slice(0, 5).join(" | ") : "none");
}
const i = h.indexOf("各题保存");
const j = h.search(/<a[^>]*btnSubmit/);
console.log(h.slice(Math.max(0,j-300), j+500).replace(/\s+/g," "));
