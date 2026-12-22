import fs from "node:fs";
const h = fs.readFileSync("quiz-582304.html","utf8");
for (const key of ["tiankongsize", "getContent(", "answerEditor'+", "getEditor("]) {
  console.log("\n#### KEY:", key);
  let idx = 0, n = 0;
  while ((idx = h.indexOf(key, idx)) >= 0 && n < 3) {
    console.log(h.slice(Math.max(0, idx-260), idx+260).replace(/\s+/g," "));
    console.log("---");
    idx += key.length; n++;
  }
}
