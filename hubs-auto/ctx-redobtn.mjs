import fs from "node:fs";
const w = fs.readFileSync("quiz-582277-work.html", "utf8");
const elems = [...w.matchAll(/<(a|button|input|div|span)[^>]{0,300}?(?:redoTest|重做|记录)[^>]{0,200}?>/g)].map(m=>m[0].slice(0,240));
console.log(elems.slice(0,10).join("\n"));
const t = fs.readFileSync("quiz-582277-work.txt","utf8");
console.log("TAIL:", t.replace(/\s+/g," ").slice(-300));
