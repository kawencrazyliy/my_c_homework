import fs from "node:fs";
const h = fs.readFileSync("cards-1-11.html", "utf8");
let i = 0, n = 0;
while ((i = h.indexOf("ans-job-icon", i)) >= 0 && n < 6) {
  n++;
  console.log("\n--- job icon @", i);
  console.log(h.slice(i - 200, i + 700).replace(/\s+/g, " ").slice(0, 900));
  i += 12;
}
let j = h.indexOf("insertdoc");
console.log("\nDOC CTX:", h.slice(Math.max(0, j - 800), j + 400).replace(/\s+/g, " ").slice(0, 1200));
