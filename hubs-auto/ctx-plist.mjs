import fs from "node:fs";
const b = fs.readFileSync("pending-now.txt");
const t = b[0] === 0xff ? b.toString("utf16le").replace(/^\uFEFF/,"") : b.toString("utf8").replace(/^\uFEFF/,"");
const j = JSON.parse(t.trim());
const ids = j.rows.map(r=>r.id);
console.log("n=", j.total, "tests left:", ids.filter(x=>["582277","582293","582304","582315"].includes(x)).join(",") || "none");
console.log(ids.join(" "));
