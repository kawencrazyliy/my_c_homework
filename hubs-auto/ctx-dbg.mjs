import fs from "node:fs";
for (const n of ["ss","wf"]) { const h = fs.readFileSync(`gjaq/dbg-593321-${n}.html`,"utf8"); let i = h.indexOf("重做"); console.log(n, "重做 idx", i); if (i>=0) console.log(h.slice(Math.max(0,i-500), i+200).replace(/\s+/g," ").slice(0,700)); }
