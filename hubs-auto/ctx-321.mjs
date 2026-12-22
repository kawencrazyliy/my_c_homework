import fs from "node:fs";
const h = fs.readFileSync("gjaq/quiz-593321.html","utf8");
console.log("tiankongsize:", [...h.matchAll(/name="tiankongsize(\d+)" value="(\d+)"/g)].map(m=>m[1]+":"+m[2]).join(", "));
console.log("editors:", [...new Set([...h.matchAll(/id="(answerEditor\d+)"/g)].map(m=>m[1]))].join(", "));
const i = h.indexOf("681257");
const seg = h.slice(i, i + 2500).replace(/\s+/g, " ");
console.log(seg.slice(0, 1800));
