import fs from "node:fs";
const b = fs.readFileSync("submit-log-unit234.txt");
const start = b.indexOf(Buffer.from("WORK URL", "utf16le"));
const body = b.subarray(start).toString("utf16le").replace(/\r/g, "");
const blocks = body.split(/WORK URL:/).filter(Boolean);
const blk = blocks[1];
console.log(blk.split("\n").filter(l=>/CONFIRM|FRAME|DONE|WORK|ERR/.test(l)).map(l=>l.slice(0,400)).join("\n"));
const c = blk.indexOf("CONFIRM");
console.log("around CONFIRM:", blk.slice(c-100, c+2500).replace(/\s+/g," "));
