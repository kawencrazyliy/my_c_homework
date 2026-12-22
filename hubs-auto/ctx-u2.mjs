import fs from "node:fs";
let h = "";
for (const f of ["quiz-582293.html","quiz-582293-work.html","work-582293.html"]) { if (fs.existsSync(f)) { h = fs.readFileSync(f,"utf8"); console.log("USING", f, h.length); break; } }
if (h) {
  const i = h.indexOf('question676305');
  console.log(h.slice(i, i+3000).replace(/\s+/g," "));
} else console.log("NO HTML FILE");
