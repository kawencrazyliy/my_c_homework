import fs from "node:fs";
const t = fs.readFileSync("gjaq-submit-log5.txt").toString("utf8").split(/\r?\n/);
for (const l of t) if (/=====|CONFIRM|本次成绩|已完成|DONE|Error|NO WORK|VERIFY/.test(l)) console.log(l.slice(0,220));
