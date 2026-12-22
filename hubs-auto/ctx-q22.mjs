import fs from "node:fs";
const h = fs.readFileSync("quiz-582277.html", "utf8");
const i = h.indexOf("676257");
console.log(i >= 0 ? h.slice(Math.max(0, i - 1500), i + 800).replace(/\s+/g, " ").slice(0, 2200) : "not found");
