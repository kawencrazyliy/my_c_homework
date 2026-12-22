import fs from "node:fs";
const c = process.argv[2];
const q = JSON.parse(fs.readFileSync(`quiz-${c}.json`, "utf8"));
for (const x of q.questions) {
  console.log(`\n#${x.num} ${x.type} qid=${x.qid}`);
  console.log(x.stem.replace(/\s+/g, " "));
  if (x.options?.length) console.log(x.options.map(o => `${o.letter}. ${o.text}`).join(" | "));
}
