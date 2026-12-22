import fs from "node:fs";
const h = fs.readFileSync("video-frame-studentstudy.html", "utf8");
const re = /<iframe[^>]*>/g; let m; let n=0;
while ((m = re.exec(h)) && n < 12) {
  const s = m[0];
  if (/objectid|knowledge|data|cards|video/.test(s)) { console.log(s.slice(0, 600)); console.log("---"); n++; }
}
const i = h.indexOf("objectId");
console.log("OBJECTID ctx:", h.slice(i-500, i+800).replace(/\s+/g, " "));
