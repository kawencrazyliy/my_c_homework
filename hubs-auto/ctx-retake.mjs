import fs from "node:fs";
for (const f of ["quiz-582277-work.html","quiz-582277-result.html"]) {
  const h = fs.readFileSync(f, "utf8");
  console.log("==", f, "len", h.length);
  for (const kw of ["重做","重答","再做","重新作答","再次作答","次数","retake","reset","redo","开始答题"]) {
    const n = h.split(kw).length - 1;
    if (n) console.log(kw, n);
  }
}
const w = fs.readFileSync("quiz-582277-work.html","utf8");
const m = w.match(/<a[^>]*>[^<]{0,20}<\/a>/g) || [];
console.log("links:", m.slice(-15).join("\n"));
