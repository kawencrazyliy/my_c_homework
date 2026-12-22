import fs from "node:fs";
const q = JSON.parse(fs.readFileSync("quiz-582293.json","utf8"));
console.log("TITLE:", q.title);
for (const x of q.questions) {
  console.log(`[${x.num}] (${x.type}) qid=${x.qid}`);
  console.log("  STEM:", (x.stem||"").replace(/\s+/g," ").slice(0,500));
  for (const o of x.options||[]) console.log(`    ${o.letter}. ${(o.text||"").replace(/\s+/g," ").slice(0,150)}`);
  if (x.blanks) console.log("   blanks:", JSON.stringify(x.blanks));
  if (!x.options || x.options.length === 0) console.log("   RAW:", JSON.stringify(x).slice(0, 700));
}
