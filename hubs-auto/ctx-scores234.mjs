import fs from "node:fs";
const b = fs.readFileSync("submit-log-unit234.txt");
const t = (b[0]===0xff? b.toString("utf16le") : b.toString("utf8")).replace(/\r/g,"");
const segs = t.split(/===== UNIT TEST (\d+) =====/);
for (let i = 1; i < segs.length; i += 2) {
  const cid = segs[i], body = segs[i+1];
  const score = body.match(/已完成[\s\S]{0,120}?第(\d+)次作答\s*本次成绩([\d.]+)分/);
  const state = body.match(/PAGE: (章节测验 [^ ]+)/);
  console.log("CHAPTER", cid, "| state:", state?.[1], "| attempt:", score?.[1], "score:", score?.[2]);
  if (!score) console.log("  tail:", body.replace(/\s+/g," ").slice(-500));
}
