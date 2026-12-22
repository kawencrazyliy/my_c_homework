import fs from "node:fs";
const f = "submit-log-unit234.txt";
if (fs.existsSync(f)) {
  const b = fs.readFileSync(f);
  const t = (b[0]===0xff? b.toString("utf16le") : b.toString("utf8")).replace(/\r/g,"");
  console.log("LEN", t.length);
  const lines = t.split("\n").filter(l => /====|WORK URL|CONFIRM CLICKED|NO WORK|DONE|成绩|第\d+次|ERRO|ERR/.test(l));
  console.log(lines.join("\n").slice(0, 2500));
}
const r = fs.readFileSync("video-run-log.txt","utf8");
console.log("RUNNER LOG TAIL:");
console.log(r.replace(/\r/g,"").split("\n").slice(-6).join("\n"));
