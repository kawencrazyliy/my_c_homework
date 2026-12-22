import fs from "node:fs";
const h = fs.readFileSync("pdf-frame.html","utf8");
console.log("LEN", h.length);
for (const kw of ["jobid", "log", "finish", "dtype", "不懂", "script src"]) {
  let i = h.toLowerCase().indexOf(kw.toLowerCase());
  console.log("\n###", kw, "->", i >= 0 ? h.slice(Math.max(0,i-200), i+400).replace(/\s+/g," ").slice(0,600) : "none");
}
console.log(h.slice(0, 1500).replace(/\s+/g," "));
