import fs from "node:fs";
const q = JSON.parse(fs.readFileSync("quiz-582277.json","utf8"));
for (const x of q.questions) {
  const stem = (x.stem||"").replace(/\s+/g," ").replace(/^Choose appropriate expressions.*?definition\.\s*/i,"").replace(/^Complete the following sentences.*?necessarily\./i,"").slice(0,180);
  console.log(`${x.num}\t${x.qid}\t${x.type}\t${stem}`);
}
