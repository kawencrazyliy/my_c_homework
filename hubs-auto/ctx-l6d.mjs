import fs from "node:fs";
const t = fs.readFileSync("gjaq-submit-log6.txt","utf8").split(/\r?\n/);
let cur=""; const res=[]; const errs=[];
for (const l of t) {
  const m = l.match(/^=====\s*(\d+)\s*=====/); if (m) { cur=m[1]; continue; }
  if (/本次成绩|最终成绩/.test(l)) res.push(cur+" "+(l.match(/已完成\s*([^ ]+).*?(本次成绩[^ ]+)/)||[])[0].slice(0,80));
  if (/Error|FAIL|VERIFY|NO WORK/.test(l)) errs.push(cur+" "+l.slice(0,100));
}
console.log("RESULTS:\n"+res.join("\n"));
console.log("ERRS:", errs.join("\n")||"none");
