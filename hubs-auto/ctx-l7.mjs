import fs from "node:fs";
const t = fs.readFileSync("gjaq-submit-log7.txt","utf16le").split(/\r?\n/);
const out=[]; for (const l of t) if (/=====|CONFIRM|本次成绩|最终成绩|ERROR|Error|NO WORK|VERIFY|FAIL|NO_EDITOR|DONE/.test(l)) out.push(l.slice(0,140));
console.log(out.join("\n"));
