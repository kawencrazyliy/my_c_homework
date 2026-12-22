import fs from "node:fs";
const b = fs.readFileSync("submit-log-unit234.txt");
const start = b.indexOf(Buffer.from("WORK URL", "utf16le"));
const body = b.subarray(start).toString("utf16le").replace(/\r/g, "");
const blocks = body.split(/WORK URL:/).filter(Boolean);
const blk = blocks[1];
const i = blk.search(/本次成绩|作答|已完成|成绩/);
console.log("idx", i, blk.slice(Math.max(0,i-200), i+300).replace(/\s+/g," "));
const frames = blk.split(/\nFRAME /);
for (const f of frames) {
  if (f.includes("selectWorkQuestionYiPiYue")) {
    console.log("RESULT FRAME HEAD:", f.slice(0, 700).replace(/\s+/g," "));
  }
}
