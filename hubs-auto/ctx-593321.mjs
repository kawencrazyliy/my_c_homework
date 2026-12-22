import fs from "node:fs";
const q = JSON.parse(fs.readFileSync("gjaq/quiz-593321.json","utf8"));
const qs = q.questions || q;
console.log(JSON.stringify(qs.filter(x=>String(x.num)==="3"||String(x.type).includes("填空")).slice(0,3).map(x=>({num:x.num,type:x.type,stem:x.stem,blanks:x.blanks,tkSize:x.tkSize})),null,1).slice(0,1500));
const t = fs.readFileSync("gjaq/quiz-593321-result.txt","utf8");
console.log("TAIL:", t.slice(-400).replace(/\n+/g," | "));
console.log("HAS 重做:", t.includes("重做"));
