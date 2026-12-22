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
let toc = cp.frames().find(f => f.url().includes('/mycourse/studentcourse'));
const pendBefore = await toc.evaluate(() => {
  let total = 0; const rows = [];
  document.querySelectorAll('div.chapter_item').forEach(el => {
    const p = el.querySelector('.catalog_points_yi');
    const n = p ? parseInt(p.textContent.trim()) : 0;
    if (n > 0) { total += n; rows.push(el.id + ':' + n); }
  });
  const cur = document.getElementById('cur582274');
  return { total, cur: cur ? cur.innerText.replace(/\s+/g, ' ').slice(0, 80) : 'not found', rows: rows.slice(0, 4) };
});
console.log('BEFORE PENDING:', JSON.stringify(pendBefore));
await toc.locator('#cur582274').click({ timeout: 8000 });
await cp.waitForTimeout(9000);
const pdf = cp.frames().find(f => f.url().includes('/ananas/modules/pdf/'));
console.log('PDF FRAME:', !!pdf);
if (pdf) {
  const res = await pdf.evaluate(() => {
    const has = typeof finishJob;
    let out = { has };
    try {
      const r = document.getElementById('img') ? 'img' : '';
      const j = window.frameElement.getAttribute('jobid');
      out.jobid = j;
      const data = Ext.decode(window.frameElement.getAttribute('data'));
      out.data = { objectid: data.objectid, name: data.name, pagenum: data.pagenum, _jobid: data._jobid, size: data.size };
      out.setting = !!(window.parent && window.parent.AttachmentSetting);
      out.checkJobFinish = checkJobFinish();
      finishJob();
      out.called = true;
    } catch (e) { out.err = String(e); }
    return out;
  });
  console.log('FINISH RESULT:', JSON.stringify(res));
  await cp.waitForTimeout(3000);
  const cards = cp.frames().find(f => f.url().includes('/knowledge/cards'));
  if (cards) {
    const cls = await cards.evaluate(() => [...document.querySelectorAll('.ans-attach-ct')].map(el => ({ cls: el.className, txt: (el.querySelector('.job-color') ? 'has-color' : '') , iframe: el.querySelector('iframe')?.getAttribute('src') })));
    console.log('CARDS NOW:', JSON.stringify(cls));
  }
}
if (!toc) toc = cp.frames().find(f => f.url().includes('/mycourse/studentcourse'));
const main2 = cp.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
await main2.getByText('章节', { exact: true }).first().click();
await cp.waitForTimeout(5000);
const toc2 = cp.frames().find(f => f.url().includes('/mycourse/studentcourse'));
const pendAfter = await toc2.evaluate(() => {
  let total = 0; const rows = [];
  document.querySelectorAll('div.chapter_item').forEach(el => {
    const p = el.querySelector('.catalog_points_yi');
    const n = p ? parseInt(p.textContent.trim()) : 0;
    if (n > 0) { total += n; rows.push(el.id + ':' + n); }
  });
  const cur = document.getElementById('cur582274');
  return { total, cur: cur ? cur.innerText.replace(/\s+/g, ' ').slice(0, 80) : 'not found', rows: rows.slice(0, 4) };
});
console.log('AFTER PENDING:', JSON.stringify(pendAfter));
await cp.screenshot({ path: ROOT + '/pdf-after.png' }).catch(() => {});
await browser.close();
