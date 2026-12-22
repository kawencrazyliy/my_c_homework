import fs from "node:fs";
const h = fs.readFileSync("gjaq/quiz-593321-result.html","utf8");
const i = h.indexOf("重做"); console.log("HAS 重做:", i>=0);
if (i>=0) console.log(h.slice(Math.max(0,i-400), i+200).replace(/\s+/g," "));
let j = h.indexOf("redoTest"); console.log("HAS redoTest:", j>=0);
if (j>=0) console.log(h.slice(Math.max(0,j-300), j+300).replace(/\s+/g," "));
const idx = h.indexOf("question681252");
console.log("editors for 681252:", (h.match(/answerEditor681252\d/g)||[]).join(","));
console.log(h.slice(idx, idx+2500).replace(/\s+/g," ").slice(0,1800));
