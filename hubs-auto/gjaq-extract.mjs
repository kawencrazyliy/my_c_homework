import { chromium } from 'playwright-core';
import fs from 'node:fs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const OUT = ROOT + '/gjaq';
fs.mkdirSync(OUT, { recursive: true });
const STATE = ROOT + '/state.json';
const STU_URL = 'https://smartcourse.hust.edu.cn/mooc-smartcourse/mooc2-ans/mooc2-ans/mycourse/stu?courseid=17310000026254&clazzid=17310000023737&cpi=17310000191762&pageHeader=0&v=0&hideHead=0';
const ids = process.argv.slice(2).filter(a => /^\d+$/.test(a));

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
console.log('COURSE OPENED');

async function toToc() {
  let toc = cp.frames().find(f => f.url().includes('/mycourse/studentcourse'));
  if (toc) return toc;
  for (let attempt = 0; attempt < 2; attempt++) {
    const ss = cp.frames().find(f => f.url().includes('/mycourse/studentstudy'));
    if (ss) {
      await ss.getByText('返回课程', { exact: false }).first().click({ timeout: 8000 }).catch(() => {});
      await cp.waitForTimeout(5000);
    }
    const main = cp.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
    if (!main) {
      await cp.goto(STU_URL, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await cp.waitForTimeout(5000);
    }
    const m2 = cp.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
    if (m2) {
      await m2.getByText('章节', { exact: true }).first().click({ timeout: 8000 }).catch(() => {});
      await cp.waitForTimeout(6000);
      toc = cp.frames().find(f => f.url().includes('/studentcourse'));
      if (toc) return toc;
    }
  }
  return null;
}

const summary = [];
for (const id of ids) {
  const row = { id, quiz: null, disc: null, err: null };
  try {
    let toc = await toToc();
    if (!toc) throw new Error('no toc');
    await toc.locator('#cur' + id).click({ timeout: 8000 });
    await cp.waitForTimeout(8000);
    let wf = cp.frames().find(f => f.url().includes('work/doHomeWorkNew'));
    let ss = cp.frames().find(f => f.url().includes('/mycourse/studentstudy'));
    for (let i = 0; i < 15 && !wf; i++) { await cp.waitForTimeout(1000); wf = cp.frames().find(f => f.url().includes('work/doHomeWorkNew')); ss = cp.frames().find(f => f.url().includes('/mycourse/studentstudy')); }
    if (!wf && ss) {
      const tab = ss.getByText('练习题', { exact: true });
      if (await tab.count()) {
        await tab.first().click({ timeout: 8000 }).catch(() => {});
        for (let i = 0; i < 12 && !wf; i++) { await cp.waitForTimeout(1000); wf = cp.frames().find(f => f.url().includes('work/doHomeWorkNew')); }
      }
    }
    if (wf) {
      const data = await wf.evaluate(() => {
        const out = [];
        for (const root of document.querySelectorAll('div.singleQuesId')) {
          const qid = (root.id || '').replace('question', '');
          const num = (root.querySelector('.Zy_TItle i')?.textContent || '').trim();
          const typeLabel = (root.querySelector('.newZy_TItle')?.textContent || '').trim();
          const titleEl = root.querySelector('.Zy_TItle .clearfix.font-cxsecret') || root.querySelector('.Zy_TItle');
          const stemClone = titleEl ? titleEl.cloneNode(true) : null;
          if (stemClone) stemClone.querySelector('.newZy_TItle')?.remove();
          const stem = stemClone ? stemClone.innerText.replace(/\s+/g, ' ').trim() : '';
          const q = { qid, num, type: typeLabel, stem };
          if (/单选|多选/.test(typeLabel)) {
            q.options = [...root.querySelectorAll('li[onclick*="addChoice"], li[onclick*="addMultipleChoice"]')].map(li => ({
              letter: li.querySelector('.num_option, .num_option_dx')?.getAttribute('data') || '',
              text: (li.querySelector('a.fl.after')?.innerText || li.querySelector('a')?.innerText || '').replace(/\s+/g, ' ').trim()
            }));
          }
          out.push(q);
        }
        const head = document.querySelector('.workTitle, .Zy_TItle')?.innerText || '';
        return { out, head: head.replace(/\s+/g, ' ').slice(0, 120), url: location.href };
      });
      fs.writeFileSync(OUT + `/quiz-${id}.json`, JSON.stringify({ chapter: id, workId: new URL(data.url).searchParams.get('workId'), url: data.url, questions: data.out }, null, 2));
      fs.writeFileSync(OUT + `/quiz-${id}.html`, await wf.content());
      row.quiz = { qcount: data.out.length, workId: new URL(data.url).searchParams.get('workId'), head: data.head };
      const t = (await wf.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 200);
      console.log('QUIZ', id, JSON.stringify(row.quiz));
    } else {
      row.quiz = { missing: true };
      console.log('QUIZ', id, 'missing');
    }
    // discussion tab
    ss = cp.frames().find(f => f.url().includes('/mycourse/studentstudy'));
    if (ss) {
      const disc = ss.getByText('讨论', { exact: false }).first();
      if (await disc.count()) {
        await disc.click({ timeout: 8000 }).catch(() => {});
        await cp.waitForTimeout(6000);
        let txt = '';
        for (const f of cp.frames()) {
          if (!f.url().includes('/mycourse/studentstudy') && !f.url().includes('discussion') && !f.url().includes('topic')) continue;
          try { const t = (await f.locator('body').innerText()).replace(/\s+/g, ' ').trim(); if (t.length > txt.length) txt = t; } catch {}
        }
        fs.writeFileSync(OUT + `/disc-${id}.txt`, txt);
        fs.writeFileSync(OUT + `/disc-${id}.html`, await ss.content().catch(() => ''));
        row.disc = { len: txt.length, text: txt.slice(0, 500) };
        console.log('DISC', id, txt.slice(0, 300));
      }
    }
    await cp.screenshot({ path: OUT + `/chap-${id}.png` }).catch(() => {});
  } catch (e) {
    row.err = String(e).slice(0, 200);
    console.log('ERR', id, row.err);
  }
  summary.push(row);
  fs.writeFileSync(OUT + '/extract-summary.json', JSON.stringify(summary, null, 1));
}
console.log('ALL DONE');
await browser.close();
