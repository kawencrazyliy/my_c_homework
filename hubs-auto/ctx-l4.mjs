import fs from "node:fs";
const b = fs.readFileSync("gjaq-submit-log4.txt");
const t = b.toString("utf8");
const lines = t.split(/\r?\n/);
const out = [];
for (const l of lines) { if (/=====|CONFIRM|已完成|本次成绩|待批阅|DONE|Error|NO WORK|VERIFY|FILL|type/.test(l)) out.push(l.slice(0,200)); }
console.log(out.slice(-40).join("\n"));
