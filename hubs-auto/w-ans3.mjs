import fs from "node:fs";
const sets = {
  "582306": { "676385":"B","676386":"C" },
  "582307": { "676387":"C","676388":"C","676389":"C" }
};
for (const [ch, answers] of Object.entries(sets)) {
  fs.writeFileSync(`quiz-${ch}-answers.json`, JSON.stringify({ chapter: ch, answers }, null, 1));
  console.log("WROTE", ch);
}
