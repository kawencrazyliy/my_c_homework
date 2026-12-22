import fs from "node:fs";
const OUT = "D:/dsh-workspace/hubs-auto/gjaq";
const A = {
  "593309": { "681244":"D", "681245":"A", "681246":"B", "681247":"哲学社会科学", "681248":"中华优秀传统文化" },
  "593310": { "681309":"C", "681310":"B", "681311":"C", "681312":"立场、观点、态度", "681313":["中华文明","马克思主义与中华优秀传统文化","中国共产党"] }
};
for (const [ch, answers] of Object.entries(A)) fs.writeFileSync(`${OUT}/quiz-${ch}-answers.json`, JSON.stringify({ chapter: ch, answers }, null, 2));
console.log("ok");
