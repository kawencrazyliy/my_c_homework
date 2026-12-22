import fs from "node:fs";
const b = fs.readFileSync("gjaq-submit-log2.txt");
console.log("len", b.length, "first bytes", b.slice(0,16).toString("hex"));
let t = b.toString("utf8");
// If contains NUL after first segment, decode UTF-16LE chunks smartly: try utf16le
if (/\u0000/.test(t)) {
  // find where ascii ends; try decoding whole as utf16le after stripping BOM-ish
  try { const u = b.toString("utf16le"); if (u.includes("WORK URL")) t = u; } catch {}
}
console.log(t.replace(/\u0000/g,"").split(/\r?\n/).filter(l => /=====|WORK URL|FILL REPORT|chosen|hidden|CONFIRM|本次成绩|已完成|待批阅|DONE|Error|NO WORK|VERIFY|FRAME|PAGE|Exit|score|分/.test(l)).slice(0,40).join("\n").slice(0, 3500));
