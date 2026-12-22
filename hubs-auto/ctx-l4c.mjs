import fs from "node:fs";
const t = fs.readFileSync("gjaq-submit-log4.txt").toString("utf8").split(/\r?\n/);
const out=[]; for (const l of t) { if (/=====|本次成绩|最终成绩|重做|DONE|Error|NO WORK|VERIFY|CONFIRM CLICKED/.test(l)) out.push(l.slice(0,230)); }
console.log(out.join("\n"));
