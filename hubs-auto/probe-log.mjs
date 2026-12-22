import { chromium } from 'playwright-core';
import fs from 'node:fs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const STATE = ROOT + '/state.json';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ storageState: STATE, viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const page = await ctx.newPage();

let recording = false;
const logs = [];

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
cp.on('request', r => {
  if (!recording) return;
  const u = r.url();
  if (u.includes('/multimedia/log')) {
    logs.push({ t: Date.now(), url: u, method: r.method(), post: r.postData() || '' });
    console.log(`\n[LOG] t=${new Date().toISOString()}\n${u}`);
  }
});
cp.on('response', async r => {
  if (!recording) return;
  if (r.url().includes('/multimedia/log')) {
    console.log('[LOG-RESP]', r.status(), (await r.text().catch(() => '')).slice(0, 300));
  }
});

const main = cp.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
await main.getByText('章节', { exact: true }).first().click({ timeout: 8000 });
await cp.waitForTimeout(6000);
const toc = cp.frames().find(f => f.url().includes('/studentcourse'));
await toc.locator('text=课程导入').first().click({ timeout: 8000 });
await cp.waitForTimeout(9000);

const vf = cp.frames().find(f => f.url().includes('/ananas/modules/video/index.html'));
const cards = cp.frames().find(f => f.url().includes('/knowledge/cards'));
if (cards) fs.writeFileSync(ROOT + '/cards-582263.html', await cards.content().catch(() => ''));

recording = true;
const playBtn = vf.locator('.vjs-big-play-button');
if (await playBtn.count()) await playBtn.first().click({ timeout: 5000 }).catch(e => console.log('PLAYBTN ERR', e.message.slice(0, 120)));
await cp.waitForTimeout(4000);
await vf.evaluate(() => { const v = document.querySelector('video'); v.playbackRate = 2; }).catch(e => console.log('RATE ERR', e.message.slice(0, 120)));

for (let i = 0; i < 8; i++) {
  await cp.waitForTimeout(10000);
  const st = await vf.evaluate(() => {
    const v = document.querySelector('video');
    return v ? { cur: Math.round(v.currentTime), dur: Math.round(v.duration), paused: v.paused, rate: v.playbackRate } : null;
  }).catch(e => ({ err: e.message }));
  console.log(`\n[STATE @${(i + 1) * 10}s]`, JSON.stringify(st));
}
await cp.screenshot({ path: ROOT + '/video-log.png', fullPage: true }).catch(() => {});
recording = false;
console.log('\nTOTAL LOG REQS:', logs.length);
await ctx.storageState({ path: STATE });
await browser.close();
