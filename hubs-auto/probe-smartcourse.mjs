import { chromium } from 'playwright-core';
import fs from 'node:fs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const STATE = ROOT + '/state.json';

const state = JSON.parse(fs.readFileSync(STATE, 'utf8'));
console.log('COOKIE DOMAINS:', [...new Set(state.cookies.map(c => c.domain))].join(', '));

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ storageState: STATE, viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const page = await ctx.newPage();

const xhrs = [];
page.on('response', r => {
  const u = r.url();
  const t = r.request().resourceType();
  if (u.includes('smartcourse') && (t === 'xhr' || t === 'fetch')) xhrs.push(`${r.status()} ${r.request().method()} ${u.slice(0, 160)}`);
});

await page.goto('https://smartcourse.hust.edu.cn/i-smartcourse/base', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(5000);
console.log('URL:', page.url(), '|', await page.title());
console.log('BODY:', (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 1500));

const links = await page.$$eval('a', as => as.map(a => ({ text: (a.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30), href: a.getAttribute('href') || '' })).filter(x => x.text || x.href));
console.log('LINKS:', JSON.stringify(links.slice(0, 60), null, 1));
await page.screenshot({ path: ROOT + '/sc-home.png', fullPage: true });

console.log('XHR HOME:\n' + xhrs.slice(-25).join('\n'));
fs.writeFileSync(ROOT + '/sc-home.html', await page.content());

// click first course in 我学的课
const course = page.getByText('专业概论').first();
console.log('COURSE_TEXT_COUNT:', await page.getByText('专业概论').count());
const newPagePromise = ctx.waitForEvent('page', { timeout: 15000 }).catch(() => null);
try {
  await course.click({ timeout: 8000 });
  console.log('CLICKED_COURSE');
} catch (e) { console.log('CLICK_COURSE_ERR:', e.message); }
const np = await newPagePromise;
await page.waitForTimeout(5000);
if (np) { await np.waitForLoadState('domcontentloaded').catch(() => {}); await np.waitForTimeout(3000); console.log('NEW_PAGE:', np.url(), '|', await np.title()); }

for (const p of ctx.pages()) {
  let url = '', title = '';
  try { url = p.url(); title = await p.title(); } catch {}
  console.log('PAGE:', url, '|', title);
}
const cur = np || page;
console.log('CUR BODY:', (await cur.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 1200));
await cur.screenshot({ path: ROOT + '/sc-course.png', fullPage: true }).catch(() => {});
fs.writeFileSync(ROOT + '/sc-course.html', await cur.content().catch(() => ''));
console.log('XHR ALL:\n' + xhrs.slice(-30).join('\n'));

await ctx.storageState({ path: STATE });
await browser.close();
