import fs from "node:fs";
const b = fs.readFileSync("submit-log-unit234.txt");
console.log("size", b.length);
console.log("head hex:", b.subarray(0, 80).toString("hex"));
const idx = b.indexOf(Buffer.from("DONE", "utf16le"));
console.log("DONE(utf16) at", idx);
console.log("around:", b.subarray(Math.max(0, idx-60), idx+10).toString("hex"));
console.log("utf8 slice:", b.subarray(0, 400).toString("utf8").replace(/\0/g, "").slice(0, 300));
