import fs from "node:fs";
const h = fs.readFileSync("gjaq-toc.html","utf8");
const items = [...h.matchAll(/<div class="chapter_item" id="cur(\d+)"[^>]*title="([^"]*)"[\s\S]{0,1200}?<\/div>\s*<\/li>/g)];
console.log("matched", items.length);
let pendingTotal = 0; const pending = [];
for (const m of items) {
  const id = m[1], title = m[2];
  const block = m[0];
  const pm = block.match(/catalog_points_yi[^>]*>([^<]*)</);
  const n = pm ? parseInt(pm[1]) : 0;
  if (n > 0) { pendingTotal += n; pending.push({ id, n, title }); }
}
console.log("pendingTotal", pendingTotal, "pendingChapters", pending.length);
for (const p of pending) console.log(p.id, p.n, p.title);
