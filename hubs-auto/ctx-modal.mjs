import fs from "node:fs";
const h = fs.readFileSync("icourse-quiz-1258730178-result.html","utf8");
const i = h.indexOf("并发限制");
console.log("idx", i);
if (i>=0) {
  const seg = h.slice(Math.max(0,i-1500), i+800);
  console.log(seg.replace(/\n/g," ").slice(0, 2300));
}
console.log("has u-modal:", h.includes("u-modal"), "| has j-submitBtn:", h.includes("j-submitBtn"));
const m = h.match(/<div[^>]*class="[^"]*(?:modal|dialog|layer|tips)[^"]*"[^>]*>/gi) || [];
console.log("modal-like:", m.slice(0,10).join("\n"));
