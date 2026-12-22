import fs from "node:fs";
const c = fs.readFileSync("after-login.html", "utf8");
let idx = 0, n = 0;
while ((idx = c.indexOf("课程平台", idx)) !== -1 && n < 10) {
  console.log("--- HIT " + (++n) + " at " + idx + " ---");
  console.log(c.slice(Math.max(0, idx - 260), idx + 260).replace(/\s+/g, " "));
  idx += 4;
}
