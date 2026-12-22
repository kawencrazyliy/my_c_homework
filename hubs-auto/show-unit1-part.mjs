import fs from "node:fs";
const q = JSON.parse(fs.readFileSync("quiz-582277.json","utf8"));
for (const x of q.questions) {
  if (["15","16","17","18","19","20","21","22","23","30","31"].includes(String(x.num))) {
    console.log("=== Q", x.num, x.type, x.qid, "blanks=" + JSON.stringify(x.blanks||[]));
    console.log("STEM:", x.stem.replace(/\s+/g," ").slice(0,300));
    for (const o of x.options||[]) console.log("   ", o.letter, (o.text||"").replace(/\s+/g," ").slice(0,120));
  }
}
