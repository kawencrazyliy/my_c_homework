import fs from "node:fs";
const j = JSON.parse(fs.readFileSync("quiz-work-info.json","utf8"));
console.log("qCount:", j.qCount, "iframes:", j.iframes.length, "bodyLen:", j.bodyTextLen);
console.log("classes:", (j.classes||[]).join(" | "));
const h = fs.readFileSync("quiz-work-frame.html","utf8");
console.log("len", h.length, "提交", (h.match(/提交/g)||[]).length, "暂时保存", (h.match(/暂时保存/g)||[]).length);
// question containers
for (const pat of [/class="TiMu"/g, /class="[^"]*TiMu[^"]*"/g, /class="[^"]*questionLi[^"]*"/g, /id="question[^"]*"/g, /name="answer[^"]*"/g]) {
  const m = [...new Set((h.match(pat)||[]))];
  console.log(pat, "->", m.length, m.slice(0,8).join(" "));
}
const i = h.indexOf("Unit 1 检测题");
console.log("--- around title ---\n", h.slice(Math.max(0,i-500), i+200).replace(/\s+/g,' '));
// first 单选 question HTML
const j1 = h.indexOf("题量");
console.log("--- around 题量 ---\n", h.slice(Math.max(0,j1-100), j1+400).replace(/\s+/g,' '));
