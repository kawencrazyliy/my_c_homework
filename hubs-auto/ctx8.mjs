import fs from "node:fs";
const h = fs.readFileSync("quiz-work-frame.html","utf8");
const blocks = h.split('<div class="singleQuesId"').slice(1);
console.log("blocks:", blocks.length);
const types = {};
for (const b of blocks) {
  const id = (b.match(/id="(question\d+)"/)||[])[1];
  const label = (b.match(/<span class="newZy_TItle">([^<]*)<\/span>/)||[])[1] || "?";
  const inputs = [...b.matchAll(/<input[^>]*>/g)].map(m=>m[0]);
  const text = b.replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim().slice(0, 90);
  const maxLen = Math.max(...inputs.map(i => i.length));
  types[label] = (types[label]||0)+1;
  if (!globalThis["shown_"+label]) {
    globalThis["shown_"+label] = true;
    console.log("\n=== TYPE", label, id, "inputs:", inputs.length, "===");
    console.log("TEXT:", text);
    console.log("INPUTS:", inputs.slice(0,6).join("\n").replace(/&quot;/g,'"').slice(0,1200));
    if (b.length < 3000) console.log("RAW:", b.slice(0,1500).replace(/\s+/g," "));
  }
}
console.log("TYPES:", JSON.stringify(types));
