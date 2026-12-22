const fs = require("fs");
const state = JSON.parse(fs.readFileSync("state.json","utf8"));
const cookie = state.cookies.map(c => c.name + "=" + c.value).join("; ");
(async () => {
  const r = await fetch("https://smartcourse.hust.edu.cn/ananas/ueditor/documentJob.js?v=2026-0227-1800", { headers: { cookie, "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36" } });
  const t = await r.text();
  fs.writeFileSync("documentJob.js", t);
  console.log("STATUS", r.status, "LEN", t.length);
  for (const kw of ["finishJob", "checkJobFinish", "reading", "jobfinish", "log"]) {
    let i = t.indexOf(kw);
    console.log("###", kw, "->", i >= 0 ? t.slice(Math.max(0,i-150), i+450).replace(/\s+/g," ").slice(0,600) : "none");
  }
})();
