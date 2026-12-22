import fs from "node:fs";
const h = fs.readFileSync("vocab-task-1-1.html", "utf8");
console.log("TITLE:", (h.match(/<title>([^<]*)<\/title>/)||[])[1]);
const forms = [...h.matchAll(/<form[^>]*>/g)].map(m=>m[0]);
console.log("FORMS:", forms.slice(0,5).join("\n"));
const btns = [...h.matchAll(/<(?:button|a|input)[^>]*(?:submit|保存|提交|save|submitWork|submit_work)[^>]*>[^<]*</g)].map(m=>m[0].slice(0,200));
console.log("BTN-like:", btns.slice(0,20).join("\n"));
const ids = [...h.matchAll(/id="([^"]*)"[^>]*>[^<]*(?:提交|保存)/g)].map(m=>m[1]);
console.log("ID near 提交/保存:", ids.slice(0,20));
// print contexts around 提交
let idx = -1, n = 0;
while ((idx = h.indexOf("提交", idx+1)) >= 0 && n < 8) { console.log("---CTX---\n", h.slice(Math.max(0,idx-250), idx+80).replace(/\s+/g," ")); n++; }
// scripts
console.log("SCRIPTS:", [...h.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m=>m[1]).filter(s=>/work|exercise|homework|answer|question/i.test(s)).join("\n"));
// class names of question items
const cls = [...h.matchAll(/class="([^"]*(?:TiMu|question|timu|work|answer|que)[^"]*)"/gi)].map(m=>m[1]);
console.log("QCLASS sample:", [...new Set(cls)].slice(0,30).join(" | "));
