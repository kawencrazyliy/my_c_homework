import fs from "node:fs";
const t = fs.readFileSync("gjaq-submit-log6.txt").toString("utf8").split(/\r?\n/);
const out=[]; for (const l of t) if (/=====|CONFIRM|本次成绩|最终成绩|已完成|DONE|Error|NO WORK|VERIFY|FAIL|NO_EDITOR/.test(l)) out.push(l.slice(0,190));
console.log(out.slice(-40).join("\n"));
