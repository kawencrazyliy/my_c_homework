import fs from "node:fs";
const t = fs.readFileSync("gjaq-submit-593334.txt","utf16le");
const m = t.match(/(已完成.{0,80})/g);
console.log(m ? m[0] : "no match");
