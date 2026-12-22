import fs from "node:fs";
const h = fs.readFileSync("quiz-582304.html","utf8");
for (const key of ["function addChoice", "btnSubmit", "answertype", "function submit"]) {
  let idx = 0, n = 0;
  console.log("\n#### KEY:", key);
  while ((idx = h.indexOf(key, idx)) >= 0 && n < 4) {
    console.log(h.slice(Math.max(0, idx-300), idx+500).replace(/\s+/g," "));
    console.log("---");
    idx += key.length; n++;
  }
}
console.log("SCRIPTS:", [...h.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m => m[1]).join("\n").slice(0,1500));
