import { openCourse, toToc, readPending } from './pending.mjs';
const { browser, cp } = await openCourse();
const toc = await toToc(cp);
const p = await readPending(toc);
console.log("TOTAL", p.total, "CHAPTERS", p.chapters);
for (const r of p.rows) console.log(r.id, r.n, (r.title.includes("单元测试") ? "[TEST] " : "") + r.title);
await browser.close();
