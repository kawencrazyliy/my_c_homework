import fs from "node:fs";
const h = fs.readFileSync("quiz-582277-result.html", "utf8");
let i = -1, n = 0;
while ((i = h.indexOf("重做", i + 1)) >= 0) { n++; console.log("---", n, "::", h.slice(Math.max(0, i - 500), i + 150).replace(/\s+/g, " ")); }
