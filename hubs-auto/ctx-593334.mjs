import fs from "node:fs";
const t = fs.readFileSync("gjaq-submit-593334.txt","utf16le").split(/\r?\n/);
const keep = t.filter(l => /CONFIRM|本次成绩|已完成|待完成|SUBMIT INCOMPLETE|DONE|Error|NO WORK|VERIFY|FAIL|NO_EDITOR|FILL REPORT|\{"qid"/.test(l));
console.log(keep.map(l=>l.slice(0,150)).join("\n"));
