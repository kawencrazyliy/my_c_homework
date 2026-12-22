import fs from "node:fs";
const h = fs.readFileSync("quiz-582304.html","utf8");
for (const key of ["function form1submit", "btnBlueSubmit", "answertype", "answerEditor"]) {
  console.log("\n#### KEY:", key);
  let idx = 0, n = 0;
  while ((idx = h.indexOf(key, idx)) >= 0 && n < 3) {
    const seg = h.slice(Math.max(0, idx-200), idx+700).replace(/\s+/g," ");
    if (key !== "answertype" || n === 0) console.log(seg);
    console.log("---");
    idx += key.length; n++;
  }
}
console.log("has work.js:", h.includes("work.js"), "| has ananas work:", [...h.matchAll(/[\w\/.-]+work[\w.-]*\.js[^"']*/g)].slice(0,10).map(m=>m[0]).join("\n"));
