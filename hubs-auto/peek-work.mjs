import { chromium } from 'playwright-core';
import fs from 'node:fs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const STATE = ROOT + '/state.json';
const CHAPTER = process.argv[2];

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

const allFrames = () => [...ctx.pages()].flatMap(p => p.frames());
const cp = await enterCourse();
const main = cp.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
await main.getByText('章节', { exact: true }).first().click();
await cp.waitForTimeout(6000);
const toc = allFrames().find(f => f.url().includes('/mycourse/studentcourse'));
await toc.locator('#cur' + CHAPTER).click({ timeout: 8000 });
await cp.waitForTimeout(9000);
let wf = allFrames().find(f => f.url().includes('work/doHomeWorkNew') || f.url().includes('work/selectWorkQuestionYiPiYue'));
for (let i = 0; i < 15 && !wf; i++) { await cp.waitForTimeout(1000); wf = allFrames().find(f => f.url().includes('work/doHomeWorkNew') || f.url().includes('work/selectWorkQuestionYiPiYue')); }
console.log('WORK URL:', wf ? wf.url() : 'NONE');
if (wf) {
  const txt = await wf.locator('body').innerText();
  fs.writeFileSync(ROOT + `/quiz-${CHAPTER}-work.txt`, txt);
  fs.writeFileSync(ROOT + `/quiz-${CHAPTER}-work.html`, await wf.content());
  console.log('LEN:', txt.length);
}
const ss = allFrames().find(f => f.url().includes('/mycourse/studentstudy'));
if (ss) {
  const fp = ss.frameElement();
  console.log('STUDY:', ss.url().slice(0, 200));
}
await browser.close();
