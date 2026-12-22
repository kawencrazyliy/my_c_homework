import fs from "node:fs";
const b = fs.readFileSync("submit-log-unit234.txt");
const s = b.toString("utf16le");
const scores = [...s.matchAll(/本次成绩\s*([\d.]+)\s*分/g)].map(m=>m[1]);
const att = [...s.matchAll(/第\s*(\d+)\s*次作答/g)].map(m=>m[1]);
const noWork = s.includes("NO WORK");
console.log("scores:", scores.join(", "), "| attempts:", att.join(", "), "| noWork:", noWork, "| DONE:", s.split("DONE").length-1);
const parts = s.split(/UNIT TEST /);
for (const p of parts.slice(1)) {
  const cid = p.slice(0,6).replace(/[^0-9]/g,"");
  const m = p.match(/本次成绩\s*([\d.]+)\s*分/);
  console.log("chapter", cid, "score", m?.[1], "DONE", p.includes("DONE"));
}
