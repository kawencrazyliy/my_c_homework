import fs from "node:fs";
const f = "submit-log4.txt";
try {
  const t = fs.readFileSync(f, "utf8");
  console.log("LEN", t.length);
  const parts = t.split(/===== (\d+) =====/).slice(1);
  for (let i = 0; i < parts.length; i += 2) {
    const c = parts[i], body = parts[i + 1] || "";
    const scores = [...body.matchAll(/本次成绩([0-9.]+)分/g)].map(m=>m[1]);
    const done = (body.match(/章节测验 已完成/g)||[]).length;
    console.log(c, "scores:", scores.join(","), "doneCount:", done, "len:", body.length);
  }
} catch(e) { console.log("READ ERR", e.message); }
const v = fs.readFileSync("video-run-log.txt", "utf8").split(/\r?\n/).filter(l => l.trim());
console.log("--- video tail ---"); console.log(v.slice(-3).join("\n"));
