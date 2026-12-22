import fs from "node:fs";
const h = fs.readFileSync("quiz-582277.html", "utf8");
console.log("LEN", h.length);
console.log("has UE:", h.includes("getEditor"), "| has answerEditor:", h.includes("answerEditor"), "| textarea count:", (h.match(/<textarea/g)||[]).length, "| input count:", (h.match(/<input/g)||[]).length);
let i = h.indexOf("676256"); console.log("--- around q676256 (Q21) ---"); console.log(h.slice(i-200, i+1800).replace(/\s+/g," ").slice(0,1600));
i = h.indexOf("broadening"); console.log("--- Q31 raw ---"); console.log(h.slice(i-800, i+800).replace(/\s+/g," ").slice(0,1500));
