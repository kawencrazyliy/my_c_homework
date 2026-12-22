import fs from "node:fs";
const OUT = "D:/dsh-workspace/hubs-auto/gjaq";
const A = {
  "593332": { "681199":["A","B","C","D"], "681200":"false", "681201":"false", "681202":"true", "681203":"false" },
  "593333": { "681378":"B", "681379":["建军之本","强军之魂"] },
  "593334": { "681326":["A","B","C","D","E"], "681327":["A","B","C","D"], "681328":"《中华人民共和国军事设施保护法》" },
  "593335": { "681150":["A","B","C","D"], "681151":"军事上的落后" },
  "593336": { "681329":["A","C","D"], "681330":"枪杆子永远听党指挥", "681331":"总体国家安全观" }
};
for (const [ch, answers] of Object.entries(A)) fs.writeFileSync(`${OUT}/quiz-${ch}-answers.json`, JSON.stringify({ chapter: ch, answers }, null, 2));
console.log("written");
