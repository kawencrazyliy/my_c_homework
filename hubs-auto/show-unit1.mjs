import fs from "node:fs";
const q = JSON.parse(fs.readFileSync("quiz-582277.json","utf8"));
for (const x of q.questions) {
  console.log("### Q" + x.num, x.qid, x.type);
  console.log(x.stem.replace(/\s+/g, " ").slice(0, 380));
  if (x.options && x.options.length) console.log("   " + x.options.map(o => o.letter + ". " + o.text.replace(/\s+/g," ")).join(" | ").slice(0, 300));
  for (const k of Object.keys(x)) if (!["qid","num","type","stem","stemHtml","options"].includes(k)) console.log("   [" + k + "]", JSON.stringify(x[k]).slice(0,200));
}
