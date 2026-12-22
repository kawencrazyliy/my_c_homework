import { chromium } from 'playwright-core';
import fs from 'node:fs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const STATE = ROOT + '/state.json';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ storageState: STATE, viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const page = await ctx.newPage();

const api = [];
page.on('response', async r => {
  const u = r.url();
  const rt = r.request().resourceType();
  if (u.includes('smartcourse') && (rt === 'xhr' || rt === 'fetch')) {
    api.push(`${r.status()} ${r.request().method()} ${u.slice(0, 200)}`);
  }
});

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

let cp = await enterVocab();
const main = cp.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
await main.getByText('章节', { exact: true }).first().click({ timeout: 8000 });
await cp.waitForTimeout(6000);
const toc = cp.frames().find(f => f.url().includes('/studentcourse'));
console.log('TOC URL:', toc.url().slice(0, 160));

// dump structure around first chapter item
const info = await toc.evaluate(() => {
  const out = [];
  const all = document.querySelectorAll('*');
  for (const el of all) {
    if (el.children.length === 0 && /课程导入|Introduction/.test(el.textContent || '')) {
      out.push({
        tag: el.tagName, cls: el.className, id: el.id,
        text: (el.textContent || '').trim().slice(0, 80),
        html: el.outerHTML.slice(0, 500),
        parent: el.parentElement ? el.parentElement.outerHTML.slice(0, 900) : ''
      });
    }
  }
  return out.slice(0, 4);
});
console.log('ITEM INFO:', JSON.stringify(info, null, 1).slice(0, 4000));

// try clicking the first visible item containing 课程导入
const target = toc.locator('text=课程导入').first();
console.log('TARGET COUNT:', await toc.locator('text=课程导入').count());
await target.click({ timeout: 8000 }).catch(e => console.log('CLICK ERR:', e.message.slice(0, 300)));
await cp.waitForTimeout(9000);

console.log('\n=== PAGES ===');
for (const p of ctx.pages()) console.log(' -', p.url().slice(0, 200));

console.log('\n=== FRAMES AFTER CLICK ===');
for (const f of cp.frames()) {
  let txt = '';
  try { txt = (await f.locator('body').innerText()).replace(/\s+/g, ' ').trim(); } catch {}
  const ifr = await f.evaluate(() => [...document.querySelectorAll('iframe')].map(i => i.src)).catch(() => []);
  const vids = await f.evaluate(() => [...document.querySelectorAll('video')].map(v => ({ src: (v.currentSrc || v.src || '').slice(0, 120), dur: v.duration, cur: v.currentTime, paused: v.paused, rate: v.playbackRate }))).catch(() => []);
  console.log('\nURL:', f.url().slice(0, 220));
  console.log('TEXT:', txt.slice(0, 700));
  if (ifr.length) console.log('IFRAMES:', JSON.stringify(ifr.map(s => s.slice(0, 150))));
  if (vids.length) console.log('VIDEOS:', JSON.stringify(vids));
}

await cp.screenshot({ path: ROOT + '/video-1-1.png', fullPage: true }).catch(() => {});
fs.writeFileSync(ROOT + '/video-1-1.html', await cp.content().catch(() => ''));
for (const f of cp.frames()) {
  try {
    const h = await f.content();
    const n = f.url().includes('studentstudy') ? 'studentstudy' : f.url().includes('doHomeWork') ? 'work' : f.url().includes('video') || f.url().includes('player') ? 'player' : null;
    if (n) fs.writeFileSync(ROOT + `/video-frame-${n}.html`, h);
  } catch {}
}
console.log('\n=== XHR ===');
console.log([...new Set(api)].filter(s => /video|play|progress|learn|studentstudy|knowledge|task|work|activity|stat/i.test(s)).slice(-40).join('\n'));
await ctx.storageState({ path: STATE });
await browser.close();
