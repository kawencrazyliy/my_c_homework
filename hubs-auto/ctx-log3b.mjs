import fs from "node:fs";
const b = fs.readFileSync("gjaq-submit-log3.txt");
let t = b.toString("utf8");
if (/\u0000/.test(t)) { const u = b.toString("utf16le"); if (u.includes("WORK URL")) t = u; }
const lines = t.replace(/\u0000/g,"").split(/\r?\n/);
for (const l of lines) { if (/FRAME .*selectWork|本次成绩|已完成|待批阅|95|100分/.test(l)) console.log(l.slice(0,420)); }
