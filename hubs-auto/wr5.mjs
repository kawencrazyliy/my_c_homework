import fs from "node:fs";
const OUT = "D:/dsh-workspace/hubs-auto/gjaq";
const A = {
  "593337": { "681206":["A","B","C","D"], "681207":"false" },
  "593338": { "681269":"C", "681270":["A","B","C","D"], "681271":["A","B","D"] },
  "593339": { "681082":"A", "681083":"D", "681084":["B","C"], "681085":["A","B","C","D"], "681086":["A","B"] },
  "593340": { "681067":"A", "681068":"C", "681069":"C", "681070":"D", "681071":"C", "681072":"D" },
  "593341": { "681210":"D", "681211":["B","C","D"], "681212":["A","B","C","D"], "681213":["A","B","C","D"] }
};
for (const [ch, answers] of Object.entries(A)) fs.writeFileSync(`${OUT}/quiz-${ch}-answers.json`, JSON.stringify({ chapter: ch, answers }, null, 2));
console.log("written", Object.keys(A).join(","));
