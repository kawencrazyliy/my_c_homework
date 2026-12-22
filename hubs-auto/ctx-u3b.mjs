import fs from "node:fs";
const h = fs.readFileSync("quiz-582304.html","utf8");
for (const q of ["676379","676380","676381"]) {
  const i = h.indexOf("question"+q);
  console.log("==", q, "tiankongsize:", h.includes("tiankongsize"+q), "| answerEditor:", h.includes("answerEditor"+q), "| has textarea name:", (h.slice(i, i+9000).match(/<textarea[^>]*>/)||[""])[0].slice(0,160));
  const seg = h.slice(i, i+9000);
  const m = seg.match(/tiankongsize[^>]*>/); console.log("  tk:", m ? m[0].slice(0,160) : "none");
  const m2 = seg.match(/<input[^>]*name="answer\w+"[^>]*>/g); console.log("  inputs:", (m2||[]).join(" ").slice(0,200));
}
const j = JSON.parse(fs.readFileSync("quiz-582304.json","utf8"));
const qs = j.questions || j; const arr = Array.isArray(qs) ? qs : Object.values(qs);
console.log("JSON count", arr.length);
for (const q of arr.slice(-4)) console.log(JSON.stringify(q).slice(0,300));
