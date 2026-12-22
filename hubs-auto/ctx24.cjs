const fs = require("fs");
for (const f of ["video-frame-studentstudy.html","cards-582263.html","cards-1-11.html","work-582274.html"]) {
  try {
    const t = fs.readFileSync(f,"utf8");
    const hits = [];
    for (const kw of ["function finishJob", "function checkJobFinish", "finishJob"]) { let i = t.indexOf(kw); if (i>=0) hits.push(kw + "@" + i + " " + t.slice(Math.max(0,i-200), i+500).replace(/\s+/g," ").slice(0,650)); }
    console.log("\n=====", f, "LEN", t.length, "\n", hits.join("\n---\n") || "none");
  } catch (e) { console.log(f, "ERR", e.message); }
}
const h = fs.readFileSync("pdf-frame.html","utf8");
let i = h.indexOf("function renderImg");
console.log("\n=== renderImg ===\n", i>=0 ? h.slice(i, i+2600).replace(/\s+/g," ") : "none");
