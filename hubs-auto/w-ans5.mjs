import fs from "node:fs";
const sets = {
  "582311": { "676398":"C","676399":"C" },
  "582312": { "676400":"C","676401":"A" }
};
for (const [ch, answers] of Object.entries(sets)) {
  fs.writeFileSync(`quiz-${ch}-answers.json`, JSON.stringify({ chapter: ch, answers }, null, 1));
  console.log("WROTE", ch);
}
