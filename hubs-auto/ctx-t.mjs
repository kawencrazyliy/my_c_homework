import fs from "node:fs";
const t = fs.readFileSync("toc.html", "utf8");
for (const id of ["582272","582273","582274","582275","582276"]) {
  const m = t.match(new RegExp(`chapter_item[^>]*id="cur${id}"[^>]*title="([^"]*)"`));
  console.log(id, "=>", m ? m[1] : "?");
}
const q = JSON.parse(fs.readFileSync("quiz-582277.json", "utf8"));
for (const x of q.questions) if ([30,31,32,39,40].includes(x.num)) console.log("\n#"+x.num, JSON.stringify(x.stem));
