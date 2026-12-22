import { chromium } from 'playwright-core';
import fs from 'node:fs';
const ROOT = 'D:/dsh-workspace/hubs-auto';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ storageState: ROOT + '/state.json', viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const page = await ctx.newPage();
await page.goto('https://smartcourse.hust.edu.cn/i-smartcourse/base', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(3000);
const mainFr = page.frames().find(f => f.url().includes('/i-smartcourse/base'));
await mainFr.getByText('课程', { exact: true }).first().click();
await page.waitForTimeout(5000);
const listFr = page.frames().find(f => f.url().includes('/wfw/courselist/course3'));
const title = listFr.getByText('大学英语词汇解析', { exact: false }).first();
const cardLoc = title.locator('xpath=ancestor::*[.//*[normalize-space(text())="进入学习"]][1]').first();
const np = ctx.waitForEvent('page', { timeout: 15000 }).catch(() => null);
await cardLoc.getByText('进入学习', { exact: true }).first().click({ timeout: 8000 });
const cp = await np;
await cp.waitForLoadState('domcontentloaded').catch(() => {});
await cp.waitForTimeout(6000);
const main = cp.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
await main.getByText('章节', { exact: true }).first().click();
await cp.waitForTimeout(6000);
const toc = cp.frames().find(f => f.url().includes('/mycourse/studentcourse'));
const pending = await toc.evaluate(() => {
  const out = [];
  document.querySelectorAll('div.chapter_item').forEach(el => {
    const p = el.querySelector('.catalog_points_yi');
    const n = p ? parseInt(p.textContent.trim()) : 0;
    if (n > 0) out.push({ id: el.id, title: (el.getAttribute('title') || el.textContent.trim()).slice(0, 40), pending: n });
  });
  return out;
});
console.log('PENDING FIRST 6:', JSON.stringify(pending.slice(0, 6)));
console.log('PENDING COUNT:', pending.length, 'TOTAL PENDING:', pending.reduce((a, b) => a + b.pending, 0));
await toc.locator('#cur582274').click({ timeout: 8000 });
await cp.waitForTimeout(9000);
const cards = cp.frames().find(f => f.url().includes('/knowledge/cards'));
for (const f of cp.frames()) {
  const u = f.url();
  if (u.includes('pdf') || u.includes('insertdoc')) {
    console.log('PDF FRAME:', u.slice(0, 150));
    const txt = (await f.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300);
    console.log('TXT:', txt);
    fs.writeFileSync(ROOT + '/pdf-frame.html', await f.content().catch(() => ''));
  }
}
if (cards) {
  const c = await cards.evaluate(() => {
    const out = [];
    document.querySelectorAll('.ans-attach-ct').forEach(el => out.push({
      cls: el.className, html: el.outerHTML.slice(0, 500)
    }));
    return out;
  });
  console.log('CARDS CONTAINERS:');
  for (const x of c) console.log(JSON.stringify(x).slice(0, 700));
}
await cp.screenshot({ path: ROOT + '/pdf-task.png' }).catch(() => {});
await browser.close();
