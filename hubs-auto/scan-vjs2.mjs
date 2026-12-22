import fs from "node:fs";
const t = fs.readFileSync("ananas-video-index.js", "utf8");
for (const key of ["videoProgress", "receiveStudyLog", "function _0x517c7b"]) {
  let i = -1, n = 0;
  while ((i = t.indexOf(key, i + 1)) >= 0 && n < 3) {
    n++;
    console.log(`\n### ${key} @${i}`);
    console.log(t.slice(Math.max(0, i - 900), i + 500).replace(/\s+/g, " "));
  }
}
