import fs from "node:fs";
const b = fs.readFileSync("submit-log-u1.txt");
const t = (b[0]===0xff? b.toString("utf16le") : b.toString("utf8")).replace(/\r/g,"");
const line = t.split("\n").find(l => l.startsWith("FRAME") && l.includes("selectWorkQuestionYiPiYue"));
if (!line) { console.log("no result frame line"); process.exit(0); }
// split by question boundaries: "N 【题型】"
const body = line.replace(/^FRAME\s+\S+\s*=>\s*/, "");
const parts = body.split(/\s(?=\d{1,2}\s?【)/);
console.log("parts", parts.length);
for (const p of parts) {
  const m = p.match(/^(\d{1,2})\s?【(单选题|多选题|判断题|填空题|简答题)】([\s\S]*)/);
  if (!m) continue;
  const num = +m[1];
  const mine = p.match(/我的答案：\s*([\s\S]*?)\s*(\d+(?:\.\d+)?)分/);
  const correct = p.match(/正确答案：\s*([A-D、]+|true|false|[^\s]+)/);
  const score = p.match(/(\d+(?:\.\d+)?)分(?:\s|$)/g);
  const my = mine ? mine[1].trim().slice(0,80) : "?";
  const sc = mine ? mine[2] : "?";
  if (sc !== "2.5" && sc !== "5" && sc !== "10") console.log(num, m[2], "| mine:", my, "| score:", sc, "| correct:", correct?.[1]);
}
// print all question scores
const scores = [...body.matchAll(/(\d{1,2})\s?【(单选题|多选题|判断题|填空题|简答题)】/g)].map(x=>+x[1]);
console.log("nums", scores.join(","));
