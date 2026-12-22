import fs from "node:fs";
const t = fs.readFileSync("ananas-video-index.js", "utf8");
console.log("HEAD:", t.slice(0, 600).replace(/\s+/g, " "));
for (const key of ["ajax", "studylog", "progress", "duration", "saveTime", "logger", "logUrl", "api/"]) {
  const idxs = []; let i = 0;
  while ((i = t.toLowerCase().indexOf(key.toLowerCase(), i)) >= 0 && idxs.length < 4) { idxs.push(i); i += key.length; }
  console.log(`\n### ${key}: ${idxs.length} shown`);
  for (const p of idxs) console.log("   ...", t.slice(Math.max(0, p - 160), p + 220).replace(/\s+/g, " "));
}
