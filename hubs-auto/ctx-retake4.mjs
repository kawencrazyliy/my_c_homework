import fs from "node:fs";
for (const f of ["quiz-582277-work.html","quiz-582277-result.html"]) {
  const h = fs.readFileSync(f, "utf8");
  let i = -1, n = 0;
  while ((i = h.indexOf("redoTest", i + 1)) >= 0 && n < 6) { n++; console.log("==", f, "::", h.slice(Math.max(0, i - 220), i + 60).replace(/\s+/g, " ")); }
}
