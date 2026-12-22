import fs from "node:fs";
const h = fs.readFileSync("pdf-frame.html","utf8");
let i = h.indexOf("function request()");
console.log(h.slice(i, i+3200).replace(/\s+/g," "));
console.log("\n\n=== checkJobFinish ===");
let j = h.indexOf("function checkJobFinish");
console.log(h.slice(j, j+1200).replace(/\s+/g," "));
