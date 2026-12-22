import fs from "node:fs";
const h = fs.readFileSync("pdf-frame.html","utf8");
let i = h.indexOf("reading-record");
console.log(i, h.slice(Math.max(0,i-800), i+900).replace(/\s+/g," ").slice(0,1700));
console.log("\nSCRIPTS:");
for (const m of h.matchAll(/<script[^>]+src="([^"]+)"/g)) console.log(m[1]);
console.log("\njobid occur:", (h.match(/jobid|jobId|_jobId|_jobid/g)||[]).length);
