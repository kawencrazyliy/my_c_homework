import fs from "node:fs";
const h = fs.readFileSync("quiz-582277-result.html","utf8");
const m = h.match(/https?:\/\/[^"'<>\\ ]*selectWorkQuestionYiPiYue[^"'<>\\ ]*/g) || [];
console.log([...new Set(m)].join("\n").slice(0, 1500));
const all = h.match(/selectWorkQuestionYiPiYue[^"'<>\\ ]*/g) || [];
console.log([...new Set(all)].join("\n").slice(0, 1500));
