import fs from "node:fs";
const h = fs.readFileSync("gjaq-toc.html","utf8");
const parts = h.split('<div class="chapter_item"').slice(1);
let pending = [], total = 0, all = [];
for (const p of parts) {
  const id = (p.match(/id="cur(\d+)"/) || [])[1];
  if (!id) continue;
  const title = (p.match(/title="([^"]*)"/) || [])[1] || "";
  const n = parseInt((p.match(/catalog_points_yi[^>]*>\s*(\d+)/) || [])[1] || "0");
  all.push({ id, n, title });
  if (n > 0) { pending.push({ id, n, title }); total += n; }
}
console.log("all chapters", all.length, "| pending chapters", pending.length, "| pending points", total);
for (const p of pending) console.log(p.id, p.n, p.title);
