import fs from "node:fs";
const h = fs.readFileSync("quiz-work-frame.html","utf8");
const idx = h.indexOf('id="question676236"');
console.log(h.slice(idx-300, idx+3200).replace(/\s+/g,' '));
