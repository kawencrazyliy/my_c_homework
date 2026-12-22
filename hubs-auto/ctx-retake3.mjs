import fs from "node:fs";
for (const f of ["quiz-582277-work.html","quiz-582277-result.html"]) {
  const h = fs.readFileSync(f, "utf8");
  const re = /[,;{]\s*redoTest\s*\(/g; let m;
  while ((m = re.exec(h))) console.log("==", f, "::", h.slice(Math.max(0, m.index - 300), m.index + 120).replace(/\s+/g, " "));
}
