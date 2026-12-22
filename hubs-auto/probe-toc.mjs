import { chromium } from 'playwright-core';
import fs from 'node:fs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const STATE = ROOT + '/state.json';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ storageState: STATE, viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const page = await ctx.newPage();

async function enterVocab() {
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
  return cp;
}

const cp = await enterVocab();
const main = cp.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
await main.getByText('章节', { exact: true }).first().click({ timeout: 8000 });
await cp.waitForTimeout(6000);
const toc = cp.frames().find(f => f.url().includes('/studentcourse'));
const html = await toc.content();
fs.writeFileSync(ROOT + '/toc.html', html);

const items = await toc.evaluate(() => {
  const out = [];
  for (const li of document.querySelectorAll('div.chapter_item, .chapter_item')) {
    const id = li.id || '';
    const t = li.getAttribute('title') || '';
    const liEl = li.closest('li') || li;
    const txt = (liEl.textContent || '').replace(/\s+/g, ' ').trim();
    const spans = [...liEl.querySelectorAll('span, em, i')].map(s => ({ cls: (s.className || '').toString().slice(0, 30), t: (s.textContent || '').trim().slice(0, 16) })).filter(x => x.t);
    out.push({ id, title: t.slice(0, 40), liText: txt.slice(-60), spans: spans.slice(-6) });
  }
  return out;
});
console.log('COUNT:', items.length);
for (const it of items) console.log(JSON.stringify(it));
await ctx.storageState({ path: STATE });
await browser.close();
