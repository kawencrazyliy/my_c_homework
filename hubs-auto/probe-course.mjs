import { chromium } from 'playwright-core';
import fs from 'node:fs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const STATE = ROOT + '/state.json';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ storageState: STATE, viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const page = await ctx.newPage();

const xhrs = [];
page.on('response', r => {
  const u = r.url();
  const t = r.request().resourceType();
  if (u.includes('smartcourse') && (t === 'xhr' || t === 'fetch')) xhrs.push(`${r.status()} ${r.request().method()} ${u.slice(0, 170)}`);
});

const url = 'https://smartcourse.hust.edu.cn/fyportal-smartcourse/courselist/opencoursenewfy?role=3&courseId=17310000025366&clazzId=17310000022269&cpi=17310000191762&ckenc=5aae1304cf4299dbb49cf3edccfd5d55';
await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(8000);
console.log('URL:', page.url(), '|', await page.title());
console.log('FRAMES:');
for (const f of page.frames()) console.log(' - ' + f.url());
for (const f of page.frames()) {
  try {
    const txt = (await f.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 1500);
    console.log('\n--- FRAME', f.url(), '\n' + txt);
  } catch (e) { console.log('FRAME_ERR', f.url(), e.message); }
}
const links = await page.$$eval('a', as => as.map(a => ({ text: (a.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 40), href: a.getAttribute('href') || '' })).filter(x => x.text));
console.log('\nLINKS:', JSON.stringify(links.slice(0, 80), null, 1));
await page.screenshot({ path: ROOT + '/coursedetail.png', fullPage: true });
fs.writeFileSync(ROOT + '/coursedetail.html', await page.content());
console.log('\nXHR:\n' + xhrs.slice(-40).join('\n'));
await ctx.storageState({ path: STATE });
await browser.close();
