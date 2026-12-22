import { chromium } from 'playwright-core';
import fs from 'node:fs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const STATE = ROOT + '/state.json';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ storageState: STATE, viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const page = await ctx.newPage();

const reqLog = [];
let recording = false;
page.on('request', r => {
  if (!recording) return;
  const u = r.url();
  if (u.startsWith('data:') || u.includes('smartcourse-d.hust.edu.cn/video')) return;
  let pd = '';
  try { pd = (r.postData() || '').slice(0, 300); } catch {}
  reqLog.push(`${r.method()} ${u.slice(0, 220)} :: ${pd}`);
});
page.on('response', r => {
  if (!recording) return;
  const u = r.url();
  if (u.includes('smartcourse') && (r.request().resourceType() === 'xhr' || r.request().resourceType() === 'fetch')) {
    const i = reqLog.findIndex(x => x.includes(u.slice(0, 180)));
    // mark status on matching line
    if (i >= 0) reqLog[i] += ` => ${r.status()}`;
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

const cp = await enterVocab();
const main = cp.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
await main.getByText('章节', { exact: true }).first().click({ timeout: 8000 });
await cp.waitForTimeout(6000);
const toc = cp.frames().find(f => f.url().includes('/studentcourse'));
await toc.locator('text=课程导入').first().click({ timeout: 8000 });
await cp.waitForTimeout(9000);

const vf = cp.frames().find(f => f.url().includes('/ananas/modules/video/index.html'));
console.log('VIDEO FRAME:', vf && vf.url().slice(0, 140));

// read player config embedded in parent frames
const cards = cp.frames().find(f => f.url().includes('/knowledge/cards'));
console.log('CARDS FRAME:', cards && cards.url().slice(0, 140));
const ifrAttrs = await cards.evaluate(() => [...document.querySelectorAll('iframe')].map(i => ({
  id: i.id, objectid: i.getAttribute('objectid'), jobid: i.getAttribute('jobid'), mid: i.getAttribute('mid'),
  src: (i.getAttribute('src') || '').slice(0, 180), cardid: i.getAttribute('cardid')
})));
console.log('INNER IFRAMES:', JSON.stringify(ifrAttrs, null, 1));

const before = await vf.evaluate(() => {
  const v = document.querySelector('video');
  return v ? { dur: v.duration, cur: v.currentTime, paused: v.paused, rate: v.playbackRate, ready: v.readyState, muted: v.muted } : null;
});
console.log('BEFORE:', JSON.stringify(before));

recording = true;
// click the big play button if present, else play muted
const playBtn = vf.locator('.vjs-big-play-button');
if (await playBtn.count()) {
  await playBtn.first().click({ timeout: 5000 }).catch(e => console.log('PLAYBTN ERR', e.message.slice(0, 150)));
} else {
  await vf.evaluate(() => { const v = document.querySelector('video'); v.muted = true; v.play(); }).catch(e => console.log('EVAL ERR', e.message.slice(0, 150)));
}
await cp.waitForTimeout(4000);
const afterStart = await vf.evaluate(() => {
  const v = document.querySelector('video');
  return v ? { dur: v.duration, cur: v.currentTime, paused: v.paused, rate: v.playbackRate, muted: v.muted } : null;
}).catch(e => ({ err: e.message }));
console.log('AFTER START:', JSON.stringify(afterStart));

// try 2x speed to see if allowed
await vf.evaluate(() => {
  const v = document.querySelector('video');
  v.playbackRate = 2;
  return v.playbackRate;
}).then(r => console.log('RATE SET RESULT:', r)).catch(e => console.log('RATE ERR', e.message.slice(0, 150)));

await cp.waitForTimeout(14000);
const after = await vf.evaluate(() => {
  const v = document.querySelector('video');
  return v ? { dur: v.duration, cur: v.currentTime, paused: v.paused, rate: v.playbackRate, muted: v.muted } : null;
}).catch(e => ({ err: e.message }));
console.log('AFTER 18s:', JSON.stringify(after));

// look for any prompt/quiz overlays
for (const f of cp.frames()) {
  const t = await f.locator('body').innerText().catch(() => '');
  if (/题|弹|测验|选择/.test(t) && /ananas|video|cards|studentstudy/.test(f.url())) {
    console.log('TEXT in', f.url().slice(0, 100), '->', t.replace(/\s+/g, ' ').slice(0, 300));
  }
}

await cp.screenshot({ path: ROOT + '/video-play.png', fullPage: true }).catch(() => {});
recording = false;
console.log('\n=== REQUESTS DURING PLAY ===');
for (const l of reqLog) {
  if (/video|play|progress|log|report|study|task|duration|heart|videoJs|ananas|api\//i.test(l)) console.log(l);
}
console.log('--- TOTAL', reqLog.length);
fs.writeFileSync(ROOT + '/play-reqs.txt', reqLog.join('\n'));
await ctx.storageState({ path: STATE });
await browser.close();
