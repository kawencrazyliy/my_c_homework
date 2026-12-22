import fs from "node:fs";
for (const c of ["582293","582304","582315"]) {
  const q = JSON.parse(fs.readFileSync(`quiz-${c}.json`, "utf8"));
  console.log("====", c, q.title, "n=", q.questions.length);
  for (const x of q.questions) console.log(`#${x.num} qid=${x.qid} ${x.type} opts=${x.options?.length||0} blanks=${x.blanks?.length||0} tk=${x.tkSize}`);
}
