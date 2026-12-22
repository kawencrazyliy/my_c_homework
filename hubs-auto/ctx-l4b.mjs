import fs from "node:fs";
for (const f of ["gjaq-submit-log4.txt"]) {
  const t = fs.readFileSync(f).toString("utf8").split(/\r?\n/);
  const out=[]; for (const l of t) { if (/=====|CONFIRM|本次成绩|已完成|待批阅|DONE|Error|NO WORK|VERIFY/.test(l)) out.push(l.slice(0,180)); }
  console.log("=== "+f+" ==="); console.log(out.slice(-30).join("\n"));
}
