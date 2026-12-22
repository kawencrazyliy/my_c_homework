import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { notify } from './notify.mjs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const STATE = ROOT + '/state.json';
const LOG = ROOT + '/gjaq-video-run-log.txt';
const STOP = ROOT + '/GJAQ_STOP';

const log = (...a) => {
  const l = `[${new Date().toISOString()}] ${a.join(' ')}`;
  console.log(l);
  try { fs.appendFileSync(LOG, l + '\n'); } catch {}
};
if (fs.existsSync(STOP)) fs.unlinkSync(STOP);

process.on('uncaughtException', (e) => {
  log('FATAL', e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : String(e));
  notify('国安教育刷课异常退出', '脚本崩溃了：' + String(e && e.message || e).slice(0, 80) + '（详见 gjaq-video-run-log.txt）');
  process.exit(1);
});
process.on('unhandledRejection', (e) => {
  log('FATAL REJECTION', String(e && e.stack ? e.stack.split('\n')[0] : e));
  notify('国安教育刷课异常退出', '脚本异常：' + String(e && e.message || e).slice(0, 80));
  process.exit(1);
});

let netDownNotified = false;
const isOnline = async () => {
  try {
    const r = await fetch('https://smartcourse.hust.edu.cn/', { method: 'HEAD', signal: AbortSignal.timeout(8000) });
    return r.status > 0;
  } catch { return false; }
};
let nightNotified = false;
const isNightNow = () => {
  const d = new Date();
  const h = d.getHours(), m = d.getMinutes();
  return (h === 21 && m >= 50) || h >= 22 || h < 6;
};

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: [
  '--disable-background-timer-throttling',
  '--disable-backgrounding-occluded-windows',
  '--disable-renderer-backgrounding'
] });
const ctx = await browser.newContext({ storageState: STATE, viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const page = await ctx.newPage();

await page.goto('https://smartcourse.hust.edu.cn/i-smartcourse/base', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e => log('HOME ERR', e.message.slice(0, 120)));
await page.waitForTimeout(3000);
const mainFr = page.frames().find(f => f.url().includes('/i-smartcourse/base'));
if (!mainFr) { log('NOT LOGGED IN / no base frame'); notify('国安教育刷课需要重新登录', '登录已失效，重新登录后重启脚本即可继续。'); await browser.close(); process.exit(1); }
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
log('COURSE OPENED', cp.url().slice(0, 120));

async function toToc() {
  let toc = cp.frames().find(f => f.url().includes('/mycourse/studentcourse'));
  if (toc) return toc;
  for (let attempt = 0; attempt < 2; attempt++) {
    const ss = cp.frames().find(f => f.url().includes('/mycourse/studentstudy'));
    if (ss) {
      await ss.getByText('返回课程', { exact: false }).first().click({ timeout: 8000 }).catch(e => log('BACK ERR', e.message.slice(0, 100)));
      await cp.waitForTimeout(5000);
    }
    const main = cp.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
    if (main) {
      await main.getByText('章节', { exact: true }).first().click({ timeout: 8000 }).catch(e => log('TAB ERR', e.message.slice(0, 100)));
      await cp.waitForTimeout(6000);
      toc = cp.frames().find(f => f.url().includes('/studentcourse'));
      if (toc) return toc;
    }
  }
  return cp.frames().find(f => f.url().includes('/studentcourse'));
}

async function getPending(toc) {
  return await toc.evaluate(() => {
    const out = [];
    for (const item of document.querySelectorAll('div.chapter_item')) {
      const li = item.closest('li') || item;
      const c = li.querySelector('.catalog_points_yi');
      const pending = c ? parseInt((c.textContent || '').trim(), 10) : 0;
      if (pending > 0) {
        const t = item.getAttribute('title') || (li.textContent || '').trim().slice(0, 60);
        out.push({ id: (item.id || '').replace(/^cur/, ''), title: t, pending, isTest: /单元测试/.test(t) });
      }
    }
    return out;
  });
}

const vidState = (cards, idx) => cards.evaluate((idx) => {
  const ifr = document.querySelectorAll('iframe.ans-insertvideo-online')[idx];
  if (!ifr) return null;
  const doc = ifr.contentDocument;
  const v = doc && doc.querySelector('video');
  if (!v) return null;
  return { cur: +v.currentTime.toFixed(1), dur: v.duration ? +v.duration.toFixed(1) : null, paused: v.paused, ended: v.ended, rate: v.playbackRate, ready: v.readyState };
}, idx);

async function startPlay(cards, idx) {
  return await cards.evaluate((idx) => {
    const ifr = document.querySelectorAll('iframe.ans-insertvideo-online')[idx];
    const doc = ifr.contentDocument;
    const v = doc.querySelector('video');
    if (!v) return 'no video';
    const btn = doc.querySelector('.vjs-big-play-button');
    try {
      if (btn && btn.offsetParent !== null) btn.click();
      else if (v.paused) v.play();
      return 'clicked';
    } catch (e) { return 'err ' + e.message; }
  }, idx);
}

async function timeToHMS(s) {
  s = Math.max(0, Math.round(s || 0));
  return Math.floor(s / 3600) + 'h' + String(Math.floor((s % 3600) / 60)).padStart(2, '0') + 'm' + String(s % 60).padStart(2, '0') + 's';
}

const skip = new Set();
const stalls = new Map();
const openTries = new Map();
let videosDone = 0;
let totalWatched = 0;

while (!fs.existsSync(STOP)) {
  if (isNightNow()) {
    if (!nightNotified) {
      nightNotified = true;
      log('NIGHT PAUSE (23:50-06:00) -> video stopped, wait for morning');
      notify('国安教育刷课夜间暂停', '已到 23:50，国安教育视频暂停、进度已保存；06:00 后且网络恢复会自动继续。');
    }
    await cp.waitForTimeout(60000);
    continue;
  }
  nightNotified = false;
  if (!(await isOnline())) {
    if (!netDownNotified) {
      netDownNotified = true;
      log('NETWORK DOWN -> wait for recovery');
      notify('国安教育刷课网络断开', '检测到网络不通（可能是 12 点断网）。脚本会等待网络恢复后自动续播。');
    }
    await cp.waitForTimeout(30000);
    continue;
  }
  netDownNotified = false;
  let toc;
  try { toc = await toToc(); } catch (e) { log('TOC ERR', e.message.slice(0, 150)); toc = null; }
  if (!toc) { log('NO TOC, wait & retry'); await cp.waitForTimeout(5000); continue; }
  const pend = await getPending(toc).catch(e => { log('PEND ERR', e.message.slice(0, 100)); return null; });
  if (!pend) { await cp.waitForTimeout(3000); continue; }
  log('PENDING chapters=' + pend.length + ' :: ' + pend.map(p => p.title.slice(0, 14) + ':' + p.pending + (skip.has(p.id) ? '(skip)' : '')).join(' | '));
  const target = pend.find(p => !p.isTest && !skip.has(p.id));
  if (!target) { log('VIDEOS DONE? no non-test untried pending chapters'); break; }

  const tries = (openTries.get(target.id) || 0) + 1;
  openTries.set(target.id, tries);
  if (tries > 8) { log('TOO MANY OPEN ATTEMPTS -> skip chapter', target.id); notify('国安教育章节打开失败已跳过', target.title.slice(0, 24) + ' 连续 8 次打不开，已跳过。请检查登录/网络。'); skip.add(target.id); continue; }
  log('OPEN', target.id, target.title, 'pending=' + target.pending);
  let opened = false;
  try {
    await toc.locator('#cur' + target.id).click({ timeout: 8000 });
    opened = true;
  } catch (e) {
    log('ID CLICK ERR', e.message.slice(0, 100));
    try {
      await toc.getByText(target.title.slice(0, 10), { exact: false }).first().click({ timeout: 8000 });
      opened = true;
    } catch (e2) { log('TEXT CLICK ERR', e2.message.slice(0, 100)); }
  }
  if (!opened) { await cp.waitForTimeout(5000); continue; }
  await cp.waitForTimeout(9000);

  let cards = null;
  for (let i = 0; i < 25 && !cards; i++) {
    cards = cp.frames().find(f => f.url().includes('/knowledge/cards'));
    if (!cards) await cp.waitForTimeout(1000);
  }
  if (!cards) { log('NO CARDS FRAME'); await cp.waitForTimeout(3000); continue; }

  let rounds = 0;
  let reloadNeeded = false;
  let nightPaused = false;
  let noVideoLeft = false;
  while (rounds < 2 && !fs.existsSync(STOP)) {
    rounds++;
    cards = cp.frames().find(f => f.url().includes('/knowledge/cards'));
    if (!cards) break;
    const vids = await cards.evaluate(() => [...document.querySelectorAll('iframe.ans-insertvideo-online')].map((i, idx) => ({
      idx,
      objectid: i.getAttribute('objectid'),
      finished: !!i.closest('.ans-attach-ct')?.classList.contains('ans-job-finished'),
      aria: (i.closest('.ans-attach-ct')?.querySelector('.ans-job-icon')?.getAttribute('aria-label') || '')
    }))).catch(() => []);
    const v = vids.find(x => !x.finished && !x.aria.includes('已完成'));
    if (!v) { log('NO UNFINISHED VIDEO in chapter (task=' + target.id + ') -> skip chapter'); noVideoLeft = true; break; }
    log('PLAY VIDEO', v.objectid, 'idx=' + v.idx);

    const r = await startPlay(cards, v.idx).catch(e => 'err ' + e.message);
    log('START', r);
    await cp.waitForTimeout(4000);
    let st = await vidState(cards, v.idx).catch(() => null);
    log('STATE', JSON.stringify(st));
    const t0 = Date.now();
    let resumeTries = 0;
    let ended = false;
    let stalled = false;
    let pauseGaveUp = false;
    let lastLog = 0;
    let lastCur = -1;
    let lastChangeAt = Date.now();
    while (Date.now() - t0 < 80 * 60 * 1000) {
      await cp.waitForTimeout(5000);
      if (fs.existsSync(STOP)) { log('STOP FILE'); break; }
      st = await vidState(cards, v.idx).catch(() => null);
      if (!st) { log('STATE NULL'); reloadNeeded = true; break; }
      if (st.ended || (st.dur && st.cur >= st.dur - 0.5)) { ended = true; break; }
      if (isNightNow()) {
        await cards.evaluate((idx) => {
          const i = document.querySelectorAll('iframe.ans-insertvideo-online')[idx];
          const v = i && i.contentDocument && i.contentDocument.querySelector('video');
          if (v) v.pause();
        }, v.idx).catch(() => {});
        log('NIGHT PAUSE at', st.cur + '/' + st.dur, '-> stop video and wait for morning');
        if (!nightNotified) {
          nightNotified = true;
          notify('国安教育刷课夜间暂停', '已到 23:50，国安教育视频暂停、进度已保存；06:00 后且网络恢复会自动继续。');
        }
        nightPaused = true;
        break;
      }
      if (lastCur < 0 || Math.abs(st.cur - lastCur) > 0.3) { lastCur = st.cur; lastChangeAt = Date.now(); }
      else if (!st.paused && Date.now() - lastChangeAt > 90000) {
        stalled = true;
        log('VIDEO STALLED at', st.cur + '/' + st.dur, 'ready=' + st.ready, '-> reload chapter with fresh player');
        notify('国安教育视频卡住了', target.title.slice(0, 20) + ' 停在 ' + st.cur + '/' + st.dur + 's，已自动重开章节重试。');
        break;
      }
      if (st.paused) {
        resumeTries++;
        log('PAUSED at', st.cur, '/', st.dur, 'retry', resumeTries);
        if (resumeTries <= 30) await startPlay(cards, v.idx).catch(() => {});
        else { pauseGaveUp = true; log('PAUSE LOOP EXIT'); notify('国安教育视频暂停无法恢复', target.title.slice(0, 20) + ' 暂停后点了 30 次继续仍无效，已重开章节重试。'); break; }
      }
      if (Date.now() - lastLog > 300000) {
        lastLog = Date.now();
        log('WATCHING', v.objectid, st.cur + '/' + st.dur, 'rate=' + st.rate, 'paused=' + st.paused, 'eta=' + await timeToHMS((st.dur || 0) - (st.cur || 0)));
      }
    }
    if (nightPaused) { log('NIGHT PAUSE EXIT'); break; }
    if (ended) {
      videosDone++;
      totalWatched += Math.round(st.dur || 0);
      log('VIDEO ENDED ' + v.objectid + ' watched=' + await timeToHMS(st.dur || 0));
    } else {
      log('VIDEO LOOP EXIT ' + v.objectid + ' (not ended)');
    }
    await cp.waitForTimeout(12000);
    // verify task point status
    const after = await cards.evaluate((idx) => {
      const i = document.querySelectorAll('iframe.ans-insertvideo-online')[idx];
      if (!i) return null;
      const c = i.closest('.ans-attach-ct');
      return { finished: c ? c.classList.contains('ans-job-finished') : null, aria: c?.querySelector('.ans-job-icon')?.getAttribute('aria-label') || '' };
    }, v.idx).catch(() => null);
    log('TASK CHECK', JSON.stringify(after));
    if (stalled || pauseGaveUp || !ended) {
      reloadNeeded = true;
      const netOk = await isOnline();
      if (!netOk) {
        log('VIDEO INTERRUPTED but NETWORK DOWN at', st.cur + '/' + st.dur, '-> wait for network, no stall count');
      } else if (stalled) {
        const s = (stalls.get(target.id) || 0) + 1;
        stalls.set(target.id, s);
        log('STALL COUNT for', target.id, '=', s);
        if (s >= 3) { log('TOO MANY STALLS -> skip chapter', target.id); notify('国安教育章节多次卡住已跳过', target.title.slice(0, 24) + ' 卡住 3 次，已跳过，稍后需人工查看。'); skip.add(target.id); reloadNeeded = false; }
      }
      break;
    }
    // one watch pass per page open; outer loop re-reads toc & reopens fresh if needed
    break;
  }
  if (nightPaused) { log('NIGHT PAUSE -> wait for 06:00'); continue; }
  await cp.waitForTimeout(2000);

  // re-read toc to see if chapter is fully done
  const toc2 = await toToc().catch(() => null);
  if (toc2) {
    const pend2 = await getPending(toc2).catch(() => []);
    const still = pend2.find(p => p.id === target.id);
    if (still) {
      if (noVideoLeft) {
        log('CHAPTER STILL PENDING (no video left):', target.id, 'pending=' + still.pending, '-> skip video pass');
        notify('国安教育章节仍未完成', target.title.slice(0, 24) + ' 没有可播放的未完成视频但任务点仍待完成（pending=' + still.pending + '）。');
        skip.add(target.id);
      } else if (reloadNeeded) {
        log('CHAPTER STILL PENDING (reload fresh player):', target.id, 'pending=' + still.pending);
      } else {
        log('CHAPTER STILL PENDING after video:', target.id, 'pending=' + still.pending, '-> will re-check');
      }
    } else {
      log('CHAPTER COMPLETE:', target.id);
    }
  }
}

log('VIDEOS DONE videos=' + videosDone + ' totalWatched=' + await timeToHMS(totalWatched));
notify('国安教育刷课视频结束', '脚本已没有可播放的待处理章节（可能有被跳过的章节），请查看 gjaq-video-run-log.txt 确认。');
try { await ctx.storageState({ path: STATE }); } catch {}
try { await browser.close(); } catch {}
log('RUNNER EXIT');
