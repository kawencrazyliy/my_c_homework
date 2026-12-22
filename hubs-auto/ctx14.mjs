import fs from "node:fs";
const h = fs.readFileSync("quiz-work-frame.html","utf8");
for (const kw of ["answerEditor", "UE.getEditor", "getEditor(", "answerEditor6762561", "tiankong"]) {
  let i = -1, n = 0;
  while ((i = h.indexOf(kw, i+1)) >= 0 && n < 3) { console.log("\n###", kw, "\n", h.slice(Math.max(0,i-300), i+300).replace(/\s+/g," ").slice(0,700)); n++; }
}
console.log("\n--- fill-in-blank JS mention ---");
const m = [...h.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(x=>x[1]).filter(s=>/fill-in-blank|answerEditor|editorInit|editorText/i.test(s));
console.log(m.length, m.map(s=>s.slice(0,200)).join("\n---\n").slice(0,1500));
