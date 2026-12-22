import { chromium } from 'playwright-core';
import fs from 'node:fs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const STATE = ROOT + '/state.json';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ storageState: STATE, viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const page = await ctx.newPage();

page.on('response', async r => {
  const u = r.url();
  const t = r.request().resourceType();
  if (!u.includes('smartcourse') || (t !== 'xhr' && t !== 'fetch')) return;
  try {
    const body = await r.text();
    if (body.includes('大学英语词汇')) {
      console.log('\n=== BODY HIT:', u.slice(0, 200));
      const i = body.indexOf('大学英语词汇');
      console.log(body.slice(Math.max(0, i - 1200), i + 800));
    }
  } catch {}
});

await page.goto('https://smartcourse.hust.edu.cn/i-smartcourse/base', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(9000);

let fr = null;
for (const f of page.frames()) {
  try {
    const txt = await f.locator('body').innerText();
    if (txt.includes('大学英语词汇')) { fr = f; console.log('FOUND IN FRAME:', f.url()); }
  } catch {}
}
if (!fr) { console.log('NO FRAME HAS 大学英语词汇'); }
else {
  const loc = fr.getByText(/大学英语词汇/).first();
  console.log('COUNT:', await loc.count());
  const info = await loc.evaluate(el => ({
    tag: el.tagName,
    html: el.outerHTML.slice(0, 600),
    parent: el.parentElement ? el.parentElement.outerHTML.slice(0, 800) : ''
  })).catch(e => ({ err: e.message }));
  console.log('INFO:', JSON.stringify(info, null, 1));

  const newPagePromise = ctx.waitForEvent('page', { timeout: 15000 }).catch(() => null);
  await loc.click({ timeout: 8000 }).catch(e => console.log('CLICK_ERR', e.message));
  const np = await newPagePromise;
  await page.waitForTimeout(7000);
  console.log('NEW PAGE:', np ? np.url() : 'none');
  for (const p of ctx.pages()) {
    let url = '', title = '';
    try { url = p.url(); title = await p.title(); } catch {}
    console.log('PAGE:', url, '|', title);
  }
  const cur = np || page;
  console.log('CUR URL:', cur.url());
  for (const f of cur.frames()) {
    try {
      console.log('FRAME', f.url().slice(0, 160));
      console.log('TEXT:', (await f.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 600));
    } catch {}
  }
  await cur.screenshot({ path: ROOT + '/vocab.png', fullPage: true }).catch(() => {});
  fs.writeFileSync(ROOT + '/vocab.html', await cur.content().catch(() => ''));
  await ctx.storageState({ path: STATE });
}
await browser.close();
