import fs from "node:fs";
const sets = {
  "582300": { "676328":"C","676329":"D","676330":"B" },
  "582301": { "676331":"B","676332":"A","676333":"C" },
  "582302": { "676334":"C","676335":"D","676336":"B" },
  "582303": { "676337":"C","676338":"A","676339":"B","676340":"C" },
  "582305": { "676382":"A","676383":"D","676384":"A" }
};
for (const [ch, answers] of Object.entries(sets)) {
  fs.writeFileSync(`quiz-${ch}-answers.json`, JSON.stringify({ chapter: ch, answers }, null, 1));
  console.log("WROTE", ch);
}
