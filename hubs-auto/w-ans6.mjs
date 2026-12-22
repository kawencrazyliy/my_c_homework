import fs from "node:fs";
const sets = {
  "582313": { "676402":"A","676403":"C","676404":"B" },
  "582314": { "676405":"B","676406":"C","676407":"B" }
};
for (const [ch, answers] of Object.entries(sets)) {
  fs.writeFileSync(`quiz-${ch}-answers.json`, JSON.stringify({ chapter: ch, answers }, null, 1));
  console.log("WROTE", ch);
}
