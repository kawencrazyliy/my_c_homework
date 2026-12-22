import fs from "node:fs";
for (const f of ["quiz-582277-work.html","quiz-582277-result.html"]) {
  const h = fs.readFileSync(f, "utf8");
  let i = -1;
  while ((i = h.indexOf("重做", i + 1)) >= 0) console.log("==", f, "::", h.slice(Math.max(0, i - 400), i + 200).replace(/\s+/g, " "));
}
