import { openCourse, toToc, readPending } from "./pending.mjs";
const { browser, cp } = await openCourse();
const toc = await toToc(cp);
const p = await readPending(toc);
console.log("TOTAL PENDING:", p.total, "| CHAPTERS:", p.chapters);
console.log(p.rows.map(r => r.id + " | " + r.n + " | " + r.title).join("\n"));
await browser.close();
