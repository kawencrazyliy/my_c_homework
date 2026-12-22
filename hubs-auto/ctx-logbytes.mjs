import fs from "node:fs";
for (const f of ["submit-log2.txt","submit-log3.txt"]) {
  const b = fs.readFileSync(f);
  console.log("=====", f, "bytes", b.length, "BOM", b.slice(0,4).toString("hex"));
  const raw = b.toString("utf16le");
  console.log(raw.slice(0, 400).replace(/\u0000/g, ""));
  const hits = [...raw.matchAll(/本次成绩|已完成|CONFIRM CLICKED: false|CONFIRM CLICKED: (?!false)|VERIFY CODE REQUIRED|Error[^\n]*/g)].map(m => raw.slice(Math.max(0, m.index - 40), m.index + 60).replace(/\s+/g, " "));
  console.log(hits.slice(0, 30).join("\n"));
}
