import fs from "node:fs";
const h = fs.readFileSync("gjaq/quiz-593321.html","utf8");
const s = h.indexOf('id="question681254"');
const e = h.indexOf('id="question681255"');
const seg = h.slice(s, e);
console.log("editors:", [...new Set([...seg.matchAll(/id="(answerEditor\d+)"/g)].map(m=>m[1]))].join(", "));
console.log("tiankongsize:", [...seg.matchAll(/tiankongsize\d+" value="(\d+)"/g)].map(m=>m[1]).join(","));
const ti = seg.indexOf('Zy_TItle');
console.log(seg.slice(ti, ti+900).replace(/\s+/g," "));
