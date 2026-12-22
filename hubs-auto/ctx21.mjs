import fs from "node:fs";
const h = fs.readFileSync("pdf-frame.html","utf8");
let i = h.indexOf("function initIframe");
console.log("initIframe at", i);
if (i >= 0) console.log(h.slice(i, i+1500).replace(/\s+/g," "));
for (const kw of ["documentPage", "reading-record", "record", "finishJob", "jobFinish", "status'] == 'success", "document/reading", "save"]) {
  let idx = 0, n = 0;
  while ((idx = h.indexOf(kw, idx)) >= 0 && n < 2) {
    console.log("\n###", kw, "@", idx, "->", h.slice(Math.max(0,idx-200), idx+400).replace(/\s+/g," ").slice(0,600));
    idx += kw.length; n++;
  }
}
