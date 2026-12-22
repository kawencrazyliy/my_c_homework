import fs from "node:fs";
const h = fs.readFileSync("work-582274.html","utf8");
for (const kw of ["vercode", "验证码", "vercodeDiv", "验证"]) {
  let i = -1, n = 0;
  while ((i = h.indexOf(kw, i+1)) >= 0 && n < 2) { console.log("\n###", kw, "\n", h.slice(Math.max(0,i-350), i+300).replace(/\s+/g," ").slice(0,650)); n++; }
}
