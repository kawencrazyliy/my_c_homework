import fs from "node:fs";
for (const ch of ["582300","582301","582302","582303","582305"]) {
  try {
    const q = JSON.parse(fs.readFileSync(`quiz-${ch}.json`, "utf8"));
    console.log("=== CH", ch, q.title || "", "===");
    for (const x of q.questions || []) {
      console.log(`[${x.num}] (${x.type}) qid=${x.qid}`);
      console.log("  " + (x.stem || "").replace(/\n/g, " "));
      for (const o of x.options || []) console.log(`    ${o.letter}. ${o.text}`.replace(/\n/g, " "));
      if (x.blanks) console.log("   blanks:" + JSON.stringify(x.blanks));
    }
  } catch (e) { console.log(ch, "ERR", e.message); }
}
