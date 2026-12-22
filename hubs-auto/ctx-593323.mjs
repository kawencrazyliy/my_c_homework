import fs from "node:fs";
const h = fs.readFileSync("gjaq/quiz-593323.html","utf8");
// find editors / blank inputs
const ed = [...h.matchAll(/id="(answerEditor[0-9]+)"|name="(answerEditor[0-9]+)"/g)].map(m=>m[1]||m[2]);
console.log("editors:", [...new Set(ed)].join(", "));
const tk = [...h.matchAll(/name="tiankongsize(\d+)"[^>]*/g)].map(m=>m[0]);
console.log("tiankongsize:", tk.join(" | "));
// show question 681357 region
const i = h.indexOf("681357");
console.log(h.slice(i-200, i+1500).replace(/\s+/g," ").slice(0,1200));
