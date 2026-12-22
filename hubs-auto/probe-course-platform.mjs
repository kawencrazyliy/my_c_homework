import { chromium } from 'playwright-core';
import fs from 'node:fs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const STATE = ROOT + '/state.json';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({
  storageState: STATE,
  viewport: { width: 1440, height: 900 },
  locale: 'zh-CN',
});
const pagesBefore = new Set(ctx.pages());
const page = await ctx.newPage();
const resp = await page.goto('https://hubs.hust.edu.cn/', { waitUntil: 'domcontentloaded', timeout: 60000 });
console.log('HOME URL:', page.url(), '|', await page.title(), '|', resp && resp.status());
await page.waitForTimeout(3000);

const link = page.locator('a.app-name', { hasText: '课程平台' }).first();
console.log('COURSE_LINK_COUNT:', await link.count());
const newPagePromise = ctx.waitForEvent('page', { timeout: 20000 }).catch(() => null);
try {
  await link.click({ timeout: 10000 });
  console.log('CLICKED');
} catch (e) {
  console.log('CLICK_ERR:', e.message);
}
const np = await newPagePromise;
console.log('NEW_PAGE:', np ? np.url() : 'none');
await page.waitForTimeout(5000);

for (const p of ctx.pages()) {
  let url = '', title = '';
  try { url = p.url(); title = await p.title(); } catch {}
  console.log('PAGE:', url, '|', title);
}

for (const p of ctx.pages()) {
  if (pagesBefore.has(p) && p === page) continue;
  try {
    await p.waitForLoadState('domcontentloaded').catch(() => {});
    await p.waitForTimeout(3000);
    const url = p.url();
    const html = await p.content();
    const name = 'cp-' + Buffer.from(url).toString('hex').slice(0, 12);
    fs.writeFileSync(`${ROOT}/${name}.html`, html);
    await p.screenshot({ path: `${ROOT}/${name}.png`, fullPage: true }).catch(() => {});
    console.log('DUMPED', url, '->', name);
    console.log('BODY:', (await p.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 1200));
  } catch (e) {
    console.log('DUMP_ERR:', e.message);
  }
}

await ctx.storageState({ path: STATE });
await browser.close();
