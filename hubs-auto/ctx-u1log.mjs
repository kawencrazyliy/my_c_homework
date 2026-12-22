import fs from "node:fs";
const b = fs.readFileSync("submit-log-u1.txt");
let t = b[0] === 0xff ? b.toString("utf16le") : b.toString("utf8");
console.log("len", t.length);
console.log(t.replace(/\r/g, "").slice(0, 1800));
console.log("...TAIL...");
console.log(t.replace(/\r/g, "").slice(-1500));
