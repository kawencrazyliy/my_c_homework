import fs from "node:fs";
const c = fs.readFileSync("sc-home.html", "utf8");
console.log("LEN:", c.length);
console.log("IFRAMES:", (c.match(/<iframe[^>]*>/g) || []).slice(0, 10).join("\n"));
console.log("HAS 我学的课:", c.includes("我学的课"), "| HAS 专业概论:", c.includes("专业概论"), "| HAS 实验室:", c.includes("实验室安全"));
const idx = c.indexOf("我学的课");
if (idx >= 0) console.log(c.slice(idx - 300, idx + 500).replace(/\s+/g, " "));
console.log("SCRIPT SRCS:", (c.match(/<script[^>]+src="([^"]+)"/g) || []).slice(0, 25).join("\n"));
