import fs from "node:fs";
const b = fs.readFileSync("submit-log4.txt");
console.log("bytes", b.length, "head hex", b.slice(0,32).toString("hex"));
console.log(b.slice(0, 700).toString("utf8").replace(/\u0000/g,""));
console.log("...TAIL...");
console.log(b.slice(-900).toString("utf8").replace(/\u0000/g,""));
