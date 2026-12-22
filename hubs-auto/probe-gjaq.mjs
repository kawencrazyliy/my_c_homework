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
const info = await listFr.evaluate(() => {
  const out = [];
  document.querySelectorAll('li.w_couritem, .w_couritem').forEach(li => {
    if (li.textContent.includes('国家安全教育')) {
      const ds = {};
      for (const a of li.getAttributeNames()) if (a.startsWith('data-') || ['cid','classid','kname','kcenc','ckenc','clazzenc','personid','source'].includes(a)) ds[a] = li.getAttribute(a);
      out.push({ attrs: ds, text: li.textContent.replace(/\s+/g,' ').slice(0,200), html: li.outerHTML.slice(0, 800) });
    }
  });
  if (!out.length) out.push({ text: 'no li.w_couritem; found links: ' + [...document.querySelectorAll('a')].filter(a=>a.textContent.includes('国家安全')).map(a=>a.outerHTML.slice(0,400)).join(' || ') });
  return out;
});
console.log(JSON.stringify(info, null, 1).slice(0, 3000));
const title = listFr.getByText('国家安全教育', { exact: false }).first();
const cardLoc = title.locator('xpath=ancestor::*[.//*[normalize-space(text())="进入学习"]][1]').first();
const np = ctx.waitForEvent('page', { timeout: 15000 }).catch(() => null);
await cardLoc.getByText('进入学习', { exact: true }).first().click({ timeout: 8000 });
const cp = await np;
await cp.waitForLoadState('domcontentloaded').catch(() => {});
await cp.waitForTimeout(6000);
console.log('CP URL:', cp.url().slice(0, 300));
console.log('TITLE:', await cp.title());
console.log('FRAMES:', cp.frames().map(f => f.url().slice(0, 110)).join('\n'));
await browser.close();
