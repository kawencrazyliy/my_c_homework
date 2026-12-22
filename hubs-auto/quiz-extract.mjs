import { chromium } from 'playwright-core';
import fs from 'node:fs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const STATE = ROOT + '/state.json';
const CHAPTER = process.argv[2];
const MODE = process.argv[3] || 'exercise'; // exercise | test

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ storageState: STATE, viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const page = await ctx.newPage();

async function enterCourse() {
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

const cp = await enterCourse();
const main = cp.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
await main.getByText('章节', { exact: true }).first().click();
await cp.waitForTimeout(6000);
const toc = cp.frames().find(f => f.url().includes('/mycourse/studentcourse'));
await toc.locator('#cur' + CHAPTER).click({ timeout: 8000 });
await cp.waitForTimeout(9000);

const findWork = () => cp.frames().find(f => f.url().includes('work/doHomeWorkNew'));

if (!findWork()) {
  const ss = cp.frames().find(f => f.url().includes('/mycourse/studentstudy'));
  const tab = ss.getByText('练习题', { exact: true });
  console.log('练习题 tab:', await tab.count());
  if (await tab.count()) await tab.first().click({ timeout: 8000 }).catch(e => console.log('TAB ERR', e.message.slice(0, 100)));
  await cp.waitForTimeout(9000);
}
let wf = findWork();
if (!wf) {
  for (let i = 0; i < 10 && !wf; i++) { await cp.waitForTimeout(1000); wf = findWork(); }
}
if (!wf) { console.log('NO WORK FRAME'); await browser.close(); process.exit(1); }
console.log('WORK URL:', wf.url());
console.log('RAW:', (await wf.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 700));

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
    const stemHtml = stemClone ? stemClone.innerHTML.slice(0, 2000) : '';
    const q = { qid, num, type: typeLabel, stem, stemHtml };
    if (/单选|多选/.test(typeLabel)) {
      q.options = [...root.querySelectorAll('input[name="answer' + qid + '"]')].length
        ? [...root.querySelectorAll('li[onclick*="addChoice"], li[onclick*="addMultipleChoice"]')].map(li => ({
            letter: li.querySelector('.num_option, .num_option_dx')?.getAttribute('data') || '',
            text: (li.querySelector('a.fl.after')?.innerText || li.querySelector('a')?.innerText || '').replace(/\s+/g, ' ').trim()
          }))
        : [...root.querySelectorAll('ul li')].map(li => ({
            letter: (li.querySelector('[data]')?.getAttribute('data') || '').trim(),
            text: (li.querySelector('a')?.innerText || '').replace(/\s+/g, ' ').trim()
          }));
    } else if (/填空/.test(typeLabel)) {
      q.blanks = [...root.querySelectorAll('.blankItemDiv')].map((bd, i) => ({
        idx: i + 1,
        editorId: bd.querySelector('textarea')?.id || ('answerEditor' + qid + (i + 1)),
        textareaName: bd.querySelector('textarea')?.name || '',
        width: (bd.querySelector('textarea')?.getAttribute('style') || '')
      }));
      q.tkSize = root.querySelector('input[name^="tiankongsize"]')?.value || '';
    }
    out.push(q);
  }
  return out;
});
console.log('QCOUNT:', data.length);
fs.writeFileSync(ROOT + `/quiz-${CHAPTER}.json`, JSON.stringify({ chapter: CHAPTER, mode: MODE, extractedAt: new Date().toISOString(), questions: data }, null, 2));
fs.writeFileSync(ROOT + `/quiz-${CHAPTER}.html`, await wf.content());
console.log(JSON.stringify(data, null, 1).slice(0, 4000));
await browser.close();
