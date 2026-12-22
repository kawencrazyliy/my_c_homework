import fs from "node:fs";
const h = fs.readFileSync("gjaq-toc.html","utf8");
const i = h.indexOf('id="cur593304"');
console.log(h.slice(i-150, i+1200).replace(/\s+/g," "));
