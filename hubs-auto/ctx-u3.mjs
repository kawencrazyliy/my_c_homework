import fs from "node:fs";
const h = fs.readFileSync("quiz-582304.html","utf8");
for (const qid of ["676379","676380","676381"]) {
  const i = h.indexOf("question"+qid);
  console.log("==== Q", qid, "====");
  console.log(h.slice(Math.max(0,i-200), i+2600).replace(/\s+/g," "));
}
