import fs from "node:fs";
const c = fs.readFileSync("vocab-chapters.html", "utf8");
const i = c.indexOf("课程导入");
console.log(i >= 0 ? c.slice(Math.max(0, i - 1200), i + 600).replace(/\s+/g, " ") : "NOT FOUND in parent html");
const h = fs.readFileSync("vocab-test-1.html", "utf8");
console.log("HAS 提交:", h.includes("提交"), "| HAS 保存:", h.includes("保存"), "| LEN:", h.length);
