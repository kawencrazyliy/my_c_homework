import { chromium } from 'playwright-core';
import fs from 'node:fs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const STATE = ROOT + '/state.json';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ storageState: STATE, viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const page = await ctx.newPage();
const xhrs = [];
page.on('response', r => {
  const u = r.url();
  if (u.includes('smartcourse') && ['xhr', 'fetch', 'document'].includes(r.request().resourceType())) xhrs.push(`${r.status()} ${r.request().method()} ${u.slice(0, 250)}`);
});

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
cp.on('response', r => {
  const u = r.url();
  if (u.includes('smartcourse') && ['xhr', 'fetch'].includes(r.request().resourceType())) xhrs.push(`${r.status()} ${r.request().method()} ${u.slice(0, 250)}`);
});
const main = cp.frames().find(f => f.url().includes('/mooc2-ans/mycourse/stu'));
await main.getByText('章节', { exact: true }).first().click();
await cp.waitForTimeout(6000);
const toc = cp.frames().find(f => f.url().includes('/mycourse/studentcourse'));
await toc.getByText(/Unit 1\s*单元测试/).first().click({ timeout: 8000 });
await cp.waitForTimeout(9000);

for (const f of cp.frames()) {
  if (f.url().includes('doHomeWorkNew')) {
    console.log('WORK FRAME URL:', f.url());
    fs.writeFileSync(ROOT + '/quiz-work-frame.html', await f.content());
    // extract summary of DOM
    const info = await f.evaluate(() => {
      const out = {};
      out.title = document.title;
      out.bodyTextLen = document.body.innerText.length;
      out.btns = [...document.querySelectorAll('button,a[onclick],input[type=button],input[type=submit],.btn,.jb_btn')].map(e => ({ tag: e.tagName, id: e.id || '', cls: (e.className || '').toString().slice(0, 40), text: (e.innerText || e.value || '').trim().slice(0, 20) })).filter(x => x.text).slice(0, 40);
      out.forms = [...document.querySelectorAll('form')].map(f => ({ id: f.id || '', action: f.action, method: f.method }));
      out.inputs = [...document.querySelectorAll('input,textarea')].slice(0, 15).map(i => ({ tag: i.tagName, type: i.type, id: i.id || '', name: i.name || '', cls: (i.className || '').toString().slice(0, 40) }));
      out.iframes = [...document.querySelectorAll('iframe')].map(i => (i.src || '').slice(0, 120)).slice(0, 10);
      out.qCount = document.querySelectorAll('.TiMu, .questionLi, .timu, [class*=TiMu]').length;
      out.classes = [...new Set([...document.querySelectorAll('[class]')].map(e => e.className).filter(c => typeof c === 'string' && /timu|TiMu|question|work|answer|sub/i.test(c)))].slice(0, 30);
      return out;
    }).catch(e => ({ err: e.message }));
    console.log('INFO:', JSON.stringify(info, null, 1));
    fs.writeFileSync(ROOT + '/quiz-work-info.json', JSON.stringify(info, null, 1));
    // print the first question outerHTML
    const q1 = await f.evaluate(() => {
      const el = document.querySelector('.TiMu, .questionLi, .timu, [id^=question], .Zy_TItle, .mark_item');
      return el ? el.outerHTML.slice(0, 3000) : document.body.innerHTML.slice(0, 3000);
    }).catch(() => '');
    console.log('FIRSTQ:', q1.slice(0, 2500));
  }
}
await cp.screenshot({ path: ROOT + '/quiz-work.png', fullPage: true }).catch(() => {});
console.log('\nXHR:\n' + [...new Set(xhrs)].filter(u => /work|question|save|submit/i.test(u)).slice(-30).join('\n'));
await browser.close();
