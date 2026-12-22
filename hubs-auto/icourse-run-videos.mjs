import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { notify } from './notify.mjs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const STATE = ROOT + '/icourse163-state.json';
const LOG = ROOT + '/icourse-video-log.txt';
const STOP = ROOT + '/ICOURSE_STOP';
const LEARN = 'https://www.icourse163.org/spoc/learn/HUST-1486416181?tid=1488313494#/learn/content';

const log = (...a) => {
  const l = `[${new Date().toISOString()}] ${a.join(' ')}`;
  console.log(l);
  try { fs.appendFileSync(LOG, l + '\n'); } catch {}
};
if (fs.existsSync(STOP)) fs.unlinkSync(STOP);

process.on('uncaughtException', (e) => {
  log('FATAL', e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : String(e));
  notify('体育SPOC刷课异常退出', '脚本崩溃了：' + String(e && e.message || e).slice(0, 80));
  process.exit(1);
});
process.on('unhandledRejection', (e) => {
  log('FATAL REJECTION', String(e && e.stack ? e.stack.split('\n')[0] : e));
  notify('体育SPOC刷课异常退出', '脚本异常：' + String(e && e.message || e).slice(0, 80));
  process.exit(1);
});

const isOnline = async () => {
  try {
    const r = await fetch('https://www.icourse163.org/', { method: 'HEAD', signal: AbortSignal.timeout(8000) });
    return r.status > 0;
  } catch { return false; }
};
let netDownNotified = false, nightNotified = false;
const isNightNow = () => {
  const d = new Date();
  const h = d.getHours(), m = d.getMinutes();
  return (h === 21 && m >= 50) || h >= 22 || h < 6;
};

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: [
  '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding',
  '--autoplay-policy=no-user-gesture-required'
] });
const ctx = await browser.newContext({ storageState: STATE, viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const page = await ctx.newPage();

async function openLearn() {
  await page.goto(LEARN, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e => log('LEARN GOTO ERR', e.message.slice(0, 100)));
  await page.waitForTimeout(9000);
  if (!(await page.evaluate(() => document.body.innerText.includes('我的学校云') || document.body.innerText.includes('退出')))) {
    // maybe redirected to login
  }
  const n = await page.locator('.m-learnChapterNormal').count();
  for (let i = 0; i < n; i++) {
    const up = page.locator('.m-learnChapterNormal').nth(i).locator('.j-up').first();
    if (await up.isVisible().catch(() => false)) { await up.click().catch(() => {}); await page.waitForTimeout(600); }
  }
  await page.waitForTimeout(1200);
}

async function pendingVideos() {
  return await page.evaluate(() => [...document.querySelectorAll('.lsicon[data-cid]')]
    .filter(e => !e.classList.contains('learned') && (e.getAttribute('title') || '').includes('视频'))
    .map(e => ({ cid: e.getAttribute('data-cid'), title: e.getAttribute('title') || '' })));
}

for (let round = 0; round < 30; round++) {
  if (fs.existsSync(STOP)) { log('STOP FILE -> exit'); break; }
  if (isNightNow()) { log('NIGHT PAUSE -> wait for 06:00'); if (!nightNotified) { nightNotified = true; notify('体育SPOC夜间暂停', '已到夜间暂停时间，明早 06:00 后自动续播。'); } await page.waitForTimeout(60000); continue; }
  nightNotified = false;
  if (!(await isOnline())) { if (!netDownNotified) { netDownNotified = true; log('NETWORK DOWN -> wait'); notify('体育SPOC网络断开', '网络断了，正在等待恢复后自动续播。'); } await page.waitForTimeout(30000); continue; }
  netDownNotified = false;

  await openLearn();
  const pend = await pendingVideos();
  log('PENDING', pend.length, JSON.stringify(pend));
  if (!pend.length) { log('VIDEOS DONE'); notify('体育SPOC视频完成', '所有视频任务点已播完。'); break; }

  for (const item of pend) {
    if (fs.existsSync(STOP)) break;
    log('OPEN VIDEO', item.cid, item.title);
    const loc = page.locator(`div.lsicon[data-cid='${item.cid}']`).first();
    if (!(await loc.count().catch(() => 0))) { log('NO ITEM', item.cid); continue; }
    await loc.click({ timeout: 8000 }).catch(e => log('CLICK ERR', e.message.slice(0, 80)));
    await page.waitForTimeout(8000);
    const vinfo = await page.evaluate(() => {
      const v = document.querySelector('video');
      return v ? { cur: v.currentTime, dur: v.duration, paused: v.paused, ended: v.ended, ready: v.readyState, rate: v.playbackRate } : null;
    }).catch(() => null);
    if (!vinfo) { log('NO VIDEO ELEMENT yet, retry click'); await page.waitForTimeout(5000); }
    let last = -1, lastMove = Date.now(), ended = false, started = false;
    const deadline = Date.now() + 40 * 60 * 1000;
    while (Date.now() < deadline) {
      await page.waitForTimeout(5000);
      if (fs.existsSync(STOP)) break;
      const s = await page.evaluate(() => {
        const v = document.querySelector('video');
        return v ? { cur: v.currentTime, dur: v.duration, paused: v.paused, ended: v.ended, ready: v.readyState, rate: v.playbackRate } : null;
      }).catch(() => null);
      if (!s) { log('NO VIDEO ELEMENT'); continue; }
      if (s.ended || (s.dur > 0 && s.cur >= s.dur - 0.4)) { ended = true; log('VIDEO ENDED at', s.cur.toFixed(1), '/', s.dur.toFixed(1)); break; }
      if (s.cur > 0.5) { started = true; }
      if (s.cur > last + 0.3) { last = s.cur; lastMove = Date.now(); }
      if (!started) { await page.locator('.j-bigplaybtn').first().click({ timeout: 2000 }).catch(() => {}); }
      else if (s.paused) {
        log('PAUSED at', s.cur.toFixed(1), '/', s.dur.toFixed(1), '-> click play');
        await page.locator('.j-playbtn').first().click({ timeout: 2000 }).catch(() => {});
        await page.evaluate(() => { const v = document.querySelector('video'); if (v) v.play().catch(() => {}); }).catch(() => {});
      }
      if (Date.now() - lastMove > 150000 && started && !s.paused) {
        log('VIDEO STALLED at', s.cur.toFixed(1), '/', s.dur.toFixed(1), '-> reload');
        await page.goto(LEARN, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
        await page.waitForTimeout(9000);
        break;
      }
      if (isNightNow()) { log('NIGHT PAUSE at', s.cur.toFixed(1), '/', s.dur.toFixed(1)); await page.evaluate(() => { const v = document.querySelector('video'); if (v) v.pause(); }).catch(() => {}); ended = 'night'; break; }
      log('WATCHING', s.cur.toFixed(1) + '/' + s.dur.toFixed(1), 'rate=' + s.rate, 'paused=' + s.paused);
    }
    if (ended === 'night') { break; }
  }
  await page.waitForTimeout(3000);
}
await ctx.storageState({ path: STATE }).catch(() => {});
await browser.close();
log('RUNNER EXIT');
process.exit(0);
