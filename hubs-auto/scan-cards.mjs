import fs from "node:fs";
const h = fs.readFileSync("cards-1-11.html", "utf8");
console.log("LEN", h.length);
for (const k of ["完成条件", "任务点", "学习材料", "练习题", "倍速", "最小化", "不可拖拽", "prev_tab", "chapterCapture"]) {
  const i = h.indexOf(k);
  console.log(k, "->", i);
}
const i = h.indexOf("完成条件");
if (i >= 0) console.log(h.slice(i - 400, i + 500).replace(/\s+/g, " "));
const j = h.indexOf("学习材料");
if (j >= 0) console.log("\nTABS CTX:", h.slice(j - 500, j + 300).replace(/\s+/g, " "));
