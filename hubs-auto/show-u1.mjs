import fs from "node:fs";
const q = JSON.parse(fs.readFileSync("quiz-582277.json", "utf8"));
console.log("KEYS:", Object.keys(q), "| n:", q.questions.length, "| workId:", q.workId, "| workAnswerId:", q.workAnswerId);
for (const x of q.questions) {
  if (x.num >= 15) {
    console.log(`\n#${x.num} ${x.type} qid=${x.qid} tk=${x.tkSize}`);
    console.log(x.stem);
    if (x.options && x.options.length) console.log(x.options.map(o => `${o.letter}. ${o.text}`).join(" | "));
    if (x.blanks && x.blanks.length) console.log("BLANKS:", JSON.stringify(x.blanks));
  }
}
