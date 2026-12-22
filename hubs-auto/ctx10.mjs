import fs from "node:fs";
const h = fs.readFileSync("quiz-work-frame.html","utf8");
const txt = h.replace(/<script[\s\S]*?<\/script>/g," ").replace(/<style[\s\S]*?<\/style>/g," ").replace(/<[^>]+>/g," ").replace(/\s+/g," ");
for (const kw of ["作答","次数","限时","重做","规则","允许","截止","Chapter"]) {
  const i = txt.indexOf(kw);
  if (i>=0) console.log(kw, "=>", txt.slice(Math.max(0,i-60), i+80));
}
