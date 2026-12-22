import fs from "node:fs";
for (const f of ["submit-log2.txt","submit-log3.txt"]) {
  let b = fs.readFileSync(f); let raw;
  const nul = b[1] === 0 || b[0] === 0xFF || b[0] === 0xFE;
  raw = nul ? b.toString("utf16le").replace(/^\uFEFF/, "") : b.toString("utf8");
  console.log("=====", f, "=====");
  const parts = raw.split(/=====\s*(\d{6})\s*=====/).slice(1);
  for (let i = 0; i < parts.length; i += 2) {
    const cid = parts[i], text = parts[i+1] || "";
    const score = (text.match(/本次成绩\s*[:：]?\s*([\d.]+)\s*分/) || [])[1] || "-";
    const done = /DONE/.test(text), conf = /CONFIRM CLICKED: workpop/.test(text);
    const err = (text.match(/Error[^\n]{0,80}/) || [])[0] || "";
    console.log(cid, "score=" + score, "done=" + done, "confirm=" + conf, err);
  }
}
const h = fs.readFileSync("quiz-582304.html", "utf8");
console.log("answerEditor occurrences:", (h.match(/answerEditor/g)||[]).length);
const idx = h.indexOf("answerEditor");
if (idx >= 0) console.log(h.slice(idx - 400, idx + 400).replace(/\s+/g, " "));
const j = JSON.parse(fs.readFileSync("quiz-582315.json","utf8"));
const arr = Array.isArray(j.questions) ? j.questions : Object.values(j.questions||j);
console.log("U4 types:", arr.map(q => q.type + ":" + q.qid).join(", "));
