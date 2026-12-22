import fs from "node:fs";
const b = fs.readFileSync("submit-log-unit234.txt");
const start = b.indexOf(Buffer.from("WORK URL", "utf16le"));
const body = b.subarray(start).toString("utf16le").replace(/\r/g, "");
console.log("body len", body.length);
const blocks = body.split(/WORK URL:/).filter(Boolean);
for (const blk of blocks) {
  const url = blk.slice(0, 500).split(/\s/)[0];
  const kid = (url.match(/knowledgeid=(\d+)/) || [])[1];
  const m = blk.match(/第\s*(\d+)\s*次作答\s*本次成绩\s*([\d.]+)\s*分/);
  console.log("knowledgeid", kid, "| attempt", m?.[1], "| score", m?.[2], "| DONE", blk.includes("DONE"), "| noWork", blk.includes("NO WORK"));
}
