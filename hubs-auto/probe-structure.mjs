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

const items = await toc.evaluate(() => {
  const out = [];
  const nodes = document.querySelectorAll('div.chapter_unit, li, .catalog_name, .posCatalog_name, .unit, .catalog_title');
  const seen = new Set();
  for (const n of nodes) {
    const t = (n.textContent || '').replace(/\s+/g, ' ').trim();
    if (!t || t.length > 120) continue;
    if (!/^\d+(\.\d+)?\s/.test(t)) continue;
    const key = t.slice(0, 40);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ tag: n.tagName, cls: (n.className || '').toString().slice(0, 60), text: t, html: n.outerHTML.slice(0, 260) });
    if (out.length >= 12) break;
  }
  return out;
});
console.log('ITEMS:', JSON.stringify(items, null, 1).slice(0, 5000));

// click an unfinished chapter: 1.11 balance
const target = toc.locator('text=balance').first();
console.log('balance count:', await toc.locator('text=balance').count());
await target.click({ timeout: 8000 }).catch(e => console.log('CLICK ERR', e.message.slice(0, 200)));
await cp.waitForTimeout(8000);

console.log('\n=== FRAMES AFTER OPEN ===');
for (const f of cp.frames()) {
  if (!f.url().includes('smartcourse')) continue;
  const short = f.url().replace('https://smartcourse.hust.edu.cn', '').slice(0, 130);
  let txt = ''; try { txt = (await f.locator('body').innerText()).replace(/\s+/g, ' ').trim().slice(0, 200); } catch {}
  console.log('FRAME', short, '|', txt.slice(0, 120));
}
const cards = cp.frames().find(f => f.url().includes('/knowledge/cards'));
if (cards) {
  const h = await cards.content();
  fs.writeFileSync(ROOT + '/cards-1-11.html', h);
  const tabs = await cards.evaluate(() => [...document.querySelectorAll('#prev_tab li, .prev_ul li, [cardid]')].map(x => ({
    tag: x.tagName, cardid: x.getAttribute('cardid'), cls: (x.className || '').toString().slice(0, 50),
    text: (x.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40),
    html: x.outerHTML.slice(0, 200)
  })));
  console.log('CARDS TABS:', JSON.stringify(tabs, null, 1).slice(0, 3000));
  const ifr = await cards.evaluate(() => [...document.querySelectorAll('iframe')].map(i => ({
    objectid: i.getAttribute('objectid'), jobid: i.getAttribute('jobid'), mid: i.getAttribute('mid'),
    src: (i.getAttribute('src') || '').slice(0, 120)
  })));
  console.log('CARD IFRAMES:', JSON.stringify(ifr, null, 1));
}
await cp.screenshot({ path: ROOT + '/chapter-1-11.png', fullPage: true }).catch(() => {});
await ctx.storageState({ path: STATE });
await browser.close();
