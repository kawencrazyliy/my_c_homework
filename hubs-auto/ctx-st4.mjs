import fs from "node:fs";
const f = "submit-log4.txt";
if (fs.existsSync(f)) {
  const t = fs.readFileSync(f, "utf8");
  const parts = t.split(/===== (\d+) =====/).slice(1);
  for (let i = 0; i < parts.length; i += 2) {
    const c = parts[i], body = parts[i + 1] || "";
    const done = /章节测验 已完成/.test(body);
    const score = (body.match(/本次成绩[^ ]*分?/) || [""])[0];
    const confirm = (body.match(/CONFIRM CLICKED: [^\r\n]*/) || [""])[0];
    console.log(c, done ? "DONE" : "NOT-DONE", score, "|", confirm.map(s=>s.trim()).join(" ").slice(0,40));
  }
} else console.log("no submit-log4 yet");
const v = fs.readFileSync("video-run-log.txt", "utf8").split(/\r?\n/).filter(l => l.trim());
console.log("--- video tail ---"); console.log(v.slice(-4).join("\n"));
