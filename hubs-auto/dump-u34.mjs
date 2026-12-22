import fs from "node:fs";
for (const ch of ["582304","582315"]) {
  const q = JSON.parse(fs.readFileSync(`quiz-${ch}.json`,"utf8"));
  const lines = [`TITLE: ${q.title}  workId=${q.workId}  count=${q.questions.length}`];
  for (const x of q.questions) {
    lines.push(`\n[${x.num}] (${x.type}) qid=${x.qid}`);
    lines.push((x.stem||"").replace(/\s+/g," "));
    for (const o of x.options||[]) lines.push(`   ${o.letter}. ${(o.text||"").replace(/\s+/g," ")}`);
    if (x.blanks && x.blanks.length) lines.push("   blanks: " + JSON.stringify(x.blanks));
  }
  fs.writeFileSync(`unit-${ch}.txt`, lines.join("\n"));
  console.log("WROTE unit-"+ch+".txt", lines.length, "lines");
}
