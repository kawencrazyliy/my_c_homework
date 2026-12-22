import fs from "node:fs";
const sets = {
  "582308": { "676390":"B","676391":"D" },
  "582309": { "676392":"A","676393":"B","676394":"C" },
  "582310": { "676395":"A","676396":"B","676397":["extrovert"] }
};
for (const [ch, answers] of Object.entries(sets)) {
  fs.writeFileSync(`quiz-${ch}-answers.json`, JSON.stringify({ chapter: ch, answers }, null, 1));
  console.log("WROTE", ch);
}
