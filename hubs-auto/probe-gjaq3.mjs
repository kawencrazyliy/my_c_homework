import { chromium } from "playwright-core";
import fs from "node:fs";
const ROOT = 'D:/dsh-workspace/hubs-auto';
const STATE = ROOT + '/state.json';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ storageState: STATE, viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const page = await ctx.newPage();
await page.goto('https://smartcourse.hust.edu.cn/i-smartcourse/base', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(3000);
const mainFr = page.frames().find(f => f.url().includes('/i-smartcourse/base'));
await mainFr.getByText('课程', { exact: true }).first().click();
await page.waitForTimeout(5000);
const listFr = page.frames().find(f => f.url().includes('/wfw/courselist/course3'));
const title = listFr.getByText('国家安全教育', { exact: false }).first();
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
await toc.locator('#cur593304').click({ timeout: 8000 });
await cp.waitForTimeout(9000);
for (const p of ctx.pages()) {
  for (const f of p.frames()) {
    const u = f.url();
    if (u.includes('cards') || u.includes('ananas') || u.includes('studentstudy') || u.includes('work')) {
      console.log('FRAME:', u.slice(0, 260));
    }
  }
}
const cards = cp.frames().find(f => f.url().includes('/knowledge/cards'));
if (cards) {
  const html = await cards.content();
  fs.writeFileSync(ROOT + '/gjaq-cards-593304.html', html);
  const framesInfo = await cards.evaluate(() => {
    const out = [];
    document.querySelectorAll('iframe').forEach(fr => {
      const ct = fr.closest('.ans-attach-ct');
      const box = fr.closest('.ans-cc') || fr.parentElement;
      out.push({ src: (fr.getAttribute('src')||'').slice(0,180), ctClass: ct ? ct.className : 'no-ct', ctId: ct ? ct.id : '', html: (ct?ct.outerHTML:fr.outerHTML).slice(0, 600).replace(/\s+/g,' ') });
    });
    return out;
  });
  console.log('IFRAMES:', JSON.stringify(framesInfo, null, 1).slice(0, 4000));
  console.log('CARDS TEXT:', (await cards.locator('body').innerText()).replace(/\s+/g,' ').slice(0, 600));
}
const ss = cp.frames().find(f => f.url().includes('/mycourse/studentstudy'));
if (ss) console.log('STUDY TEXT:', (await ss.locator('body').innerText()).replace(/\s+/g,' ').slice(0, 400));
// go back to main and check 讨论
const main2 = cp.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
if (main2) {
  const disc = main2.getByText('讨论', { exact: true }).first();
  if (await disc.count()) {
    await disc.click();
    await cp.waitForTimeout(6000);
    console.log('AFTER 讨论 URLS:');
    for (const p of ctx.pages()) for (const f of p.frames()) console.log('  ', f.url().slice(0, 200));
  }
}
await browser.close();
