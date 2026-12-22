import fs from "node:fs";
const h = fs.readFileSync("quiz-582277.html", "utf8");
const i = h.indexOf('id="confirmSubWin"');
console.log(h.slice(i, i + 1400).replace(/\s+/g, " "));
