import fs from "node:fs";
const t = fs.readFileSync("pending-now.txt","utf8");
const m = t.match(/\{[\s\S]*\}/);
const j = JSON.parse(m[0]);
console.log("total", j.total, "chapters", j.chapters.length);
for (const c of j.chapters) console.log(c.id, "n="+c.n, c.title.slice(0,40));
