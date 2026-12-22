import fs from "node:fs";
const r = await fetch("https://smartcourse.hust.edu.cn/ananas/modules/video/index.js?v=2026-0710-1840");
const t = await r.text();
fs.writeFileSync("ananas-video-index.js", t);
console.log("LEN", t.length);
const re = /(?:url\s*[:=]\s*["'][^"']+["'])|(?:\/[a-zA-Z0-9_\-/]*(?:log|report|multimedia|progress|duration|play|finish)[a-zA-Z0-9_\-/]*)/g;
const hits = [...new Set(t.match(re) || [])];
console.log(hits.slice(0, 80).join("\n"));
