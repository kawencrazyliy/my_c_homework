import { chromium } from 'playwright-core';
import fs from 'node:fs';
const ROOT = 'D:/dsh-workspace/hubs-auto';
const STATE = ROOT + '/state.json';

export async function openCourse() {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const ctx = await browser.newContext({ storageState: STATE, viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
  const page = await ctx.newPage();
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
  await cp.waitForTimeout(5000);
  return { browser, ctx, cp };
}

export async function toToc(cp) {
  let main = cp.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
  if (!main) {
    const ss = cp.frames().find(f => f.url().includes('/mycourse/studentstudy'));
    if (ss) {
      await ss.getByText('返回课程', { exact: true }).first().click({ timeout: 8000 }).catch(() => {});
      await cp.waitForTimeout(5000);
    }
    if (cp.url().includes('studentstudy')) {
      await cp.goto('https://smartcourse.hust.edu.cn/mooc-smartcourse/mooc2-ans/mooc2-ans/mycourse/stu?courseid=17310000026063&clazzid=17310000023403&cpi=17310000191762&pageHeader=0&v=0&hideHead=0', { waitUntil: 'domcontentloaded' }).catch(() => {});
      await cp.waitForTimeout(5000);
    }
    main = cp.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
  }
  if (!main) throw new Error('no course main frame');
  await main.getByText('章节', { exact: true }).first().click({ timeout: 10000 });
  await cp.waitForTimeout(5000);
  let toc = cp.frames().find(f => f.url().includes('/mycourse/studentcourse'));
  if (!toc) { await cp.waitForTimeout(3000); toc = cp.frames().find(f => f.url().includes('/mycourse/studentcourse')); }
  return toc;
}

export async function readPending(toc) {
  return await toc.evaluate(() => {
    const rows = [];
    let total = 0;
    document.querySelectorAll('div.chapter_item').forEach(el => {
      const p = el.querySelector('.catalog_points_yi');
      const n = p ? parseInt(p.textContent.trim()) : 0;
      if (n > 0) {
        total += n;
        const title = (el.getAttribute('title') || el.textContent.trim()).replace(/\s+/g, ' ').slice(0, 60);
        rows.push({ id: el.id.replace(/^cur/, ''), title, n });
      }
    });
    return { total, chapters: rows.length, rows };
  });
}

if (process.argv[1] && process.argv[1].endsWith('pending.mjs')) {
  const { browser, cp } = await openCourse();
  const toc = await toToc(cp);
  const p = await readPending(toc);
  console.log(JSON.stringify(p, null, 1));
  await browser.close();
}
