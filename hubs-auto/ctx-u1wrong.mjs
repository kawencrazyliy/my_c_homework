import fs from "node:fs";
const t = fs.readFileSync("quiz-582277-work.txt", "utf8").replace(/\r/g, "");
const lines = t.split("\n").map(s => s.trim()).filter(Boolean);
console.log("lines", lines.length);
// show around 0.0 marks
for (let i = 0; i < lines.length; i++) {
  if (/^0(\.0)?\s*$|^0分$/.test(lines[i])) {
    console.log("---- wrong context @", i);
    console.log(lines.slice(Math.max(0, i - 14), i + 6).join(" | "));
  }
}
