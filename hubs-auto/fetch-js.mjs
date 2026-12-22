import { chromium } from 'playwright-core';
import fs from 'node:fs';
const ROOT = 'D:/dsh-workspace/hubs-auto';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ storageState: ROOT + '/state.json', viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const page = await ctx.newPage();
await page.goto('https://smartcourse.hust.edu.cn/i-smartcourse/base', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(2000);
const urls = [
  ['/ananas/ueditor/documentJob.js?v=2026-0227-1800', 'documentJob.js'],
  ['/mooc-ans/mooc2/js/studentstudy.js', 'studentstudy.js'],
];
for (const [u, out] of urls) {
  const r = await page.evaluate(async (u) => {
    try {
      const res = await fetch(u);
      return { status: res.status, len: (await res.clone().text()).length, ct: res.headers.get('content-type'), text: await res.text() };
    } catch (e) { return { err: String(e) }; }
  }, u);
  console.log(u, '=>', r.status, r.len, r.ct, r.err || '');
  if (r.text) {
    fs.writeFileSync(ROOT + '/' + out, r.text);
    const t = r.text;
    for (const kw of ['finishJob', 'checkJobFinish', 'reading-record']) {
      let i = t.indexOf(kw);
      console.log('  ###', kw, '->', i >= 0 ? t.slice(Math.max(0, i - 120), i + 380).replace(/\s+/g, ' ').slice(0, 520) : 'none');
    }
  }
}
await browser.close();
