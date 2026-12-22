import fs from "node:fs";
for (const f of ["quiz-582293.html","quiz-582304.html","quiz-582315.html"]) {
  const h = fs.readFileSync(f, "utf8");
  const m = h.match(/id="question(\d+)"[\s\S]{0,4000}?num_option[^>]*data="([^"]*)"[\s\S]{0,800}?num_option[^>]*data="([^"]*)"/);
  console.log(f, m ? `qid=${m[1]} data1=${m[2]} data2=${m[3]}` : "pattern not found");
  const m2 = h.match(/num_option[^>]*data="(true|false)"/);
  console.log("  has true/false data:", m2 ? m2[1] : "no");
}
