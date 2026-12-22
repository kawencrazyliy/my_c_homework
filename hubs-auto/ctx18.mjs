import fs from "node:fs";
const h = fs.readFileSync("pdf-frame.html","utf8");
for (const kw of ["function request", "function checkJobFinish", "greenligth", "sendLog", "studyLog", "/mooc-ans/", "pageView", "ajax"]) {
  let idx = 0, n = 0;
  while ((idx = h.indexOf(kw, idx)) >= 0 && n < 3) {
    console.log("\n###", kw, "->", h.slice(Math.max(0,idx-150), idx+700).replace(/\s+/g," ").slice(0,850));
    idx += kw.length; n++;
  }
}
