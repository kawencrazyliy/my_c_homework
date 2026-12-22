import fs from "node:fs";
let s = fs.readFileSync("probe-play.mjs", "utf8");
const start = s.indexOf("page.on('request'");
const end = s.indexOf("async function enterVocab()");
s = s.slice(0, start) + s.slice(end);
const handlers = `cp.on('request', r => {
  if (!recording) return;
  const u = r.url();
  if (u.startsWith('data:') || u.includes('smartcourse-d.hust.edu.cn/video')) return;
  let pd = '';
  try { pd = (r.postData() || '').slice(0, 400); } catch {}
  reqLog.push(r.method() + ' ' + u.slice(0, 220) + ' :: ' + pd);
});
cp.on('response', r => {
  if (!recording) return;
  const u = r.url();
  if (u.includes('smartcourse') && (r.request().resourceType() === 'xhr' || r.request().resourceType() === 'fetch')) {
    const i = reqLog.findIndex(x => x.includes(u.slice(0, 150)));
    if (i >= 0) reqLog[i] += ' => ' + r.status();
  }
});
`;
s = s.replace("const cp = await enterVocab();", "const cp = await enterVocab();\n" + handlers);
fs.writeFileSync("probe-play2.mjs", s);
console.log("ok", s.includes("enterVocab is not defined") ? "bad" : "good");
