import { chromium } from 'playwright-core';
import fs from 'node:fs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const STATE = ROOT + '/state.json';
const COURSE = process.env.COURSE || 'vocab';
const CTITLE = COURSE === 'gjaq' ? '国家安全教育' : '大学英语词汇解析';
const OUT = COURSE === 'gjaq' ? ROOT + '/gjaq' : ROOT;
const CHAPTER = process.argv[2];
const ANS_FILE = (process.argv[3] && !process.argv[3].startsWith('--')) ? process.argv[3] : OUT + `/quiz-${CHAPTER}-answers.json`;
const DO_SUBMIT = process.argv.includes('--submit');

const answersObj = JSON.parse(fs.readFileSync(ANS_FILE, 'utf8'));
const answers = answersObj.answers || answersObj;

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
  const title = listFr.getByText(CTITLE, { exact: false }).first();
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

const allFrames = () => [...ctx.pages()].flatMap(p => p.frames());
const findWork = () => allFrames().find(f => f.url().includes('work/doHomeWorkNew'));
let wf = findWork();
if (!wf) {
  let ss = allFrames().find(f => f.url().includes('/mycourse/studentstudy'));
  for (let i = 0; i < 12 && !ss; i++) { await cp.waitForTimeout(1000); ss = allFrames().find(f => f.url().includes('/mycourse/studentstudy')); }
  if (ss) {
    const tab = ss.getByText('练习题', { exact: true });
    if (await tab.count()) await tab.first().click({ timeout: 8000 }).catch(e => console.log('TAB ERR', e.message.slice(0, 100)));
    await cp.waitForTimeout(9000);
    wf = findWork();
  }
}
if (!wf) { for (let i = 0; i < 10 && !wf; i++) { await cp.waitForTimeout(1000); wf = findWork(); } }
if (!wf) { console.log('NO WORK FRAME'); await browser.close(); process.exit(1); }
console.log('WORK URL:', wf.url().slice(0, 200));
console.log('PAGE:', (await wf.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 200));

const report = await wf.evaluate((answers) => {
  const out = [];
  for (const [qid, ans] of Object.entries(answers)) {
    const root = document.getElementById('question' + qid);
    if (!root) { out.push({ qid, err: 'no root' }); continue; }
    const tk = root.querySelector('input[name="tiankongsize' + qid + '"]');
    const editors = root.querySelectorAll('textarea[name^="answerEditor' + qid + '"]');
    if ((tk && Array.isArray(ans)) || editors.length > 0) {
      const valsIn = Array.isArray(ans) ? ans : [ans];
      const vals = [];
      valsIn.forEach((text, i) => {
        const id = 'answerEditor' + qid + (i + 1);
        const ed = window.UE && window.UE.getEditor(id);
        if (ed) { ed.setContent(text); ed.sync(); vals.push(ed.getContentTxt ? ed.getContentTxt() : ed.getContent()); }
        else { vals.push('NO_EDITOR ' + id); }
      });
      out.push({ qid, type: 'fill', vals, hidden: [...root.querySelectorAll('textarea')].map(t => t.value).join(' | ') });
    } else if (Array.isArray(ans)) {
      for (const letter of ans) {
        const li = [...root.querySelectorAll('li[onclick]')].find(li => (li.querySelector('.num_option, .num_option_dx')?.getAttribute('data')) === letter);
        if (li) li.click();
      }
      out.push({ qid, type: 'multi', chosen: ans, hidden: root.querySelector('input[name="answer' + qid + '"]')?.value });
    } else {
      const li = [...root.querySelectorAll('li[onclick]')].find(li => (li.querySelector('.num_option, .num_option_dx')?.getAttribute('data')) === ans);
      if (li) li.click();
      out.push({ qid, type: 'single', chosen: ans, hidden: root.querySelector('input[name="answer' + qid + '"]')?.value });
    }
  }
  return out;
}, answers);

console.log('FILL REPORT:');
for (const r of report) console.log(' ', JSON.stringify(r));
await (ctx.pages().slice(-1)[0] || cp).screenshot({ path: OUT + `/quiz-${CHAPTER}-filled.png`, fullPage: true }).catch(() => {});

if (!DO_SUBMIT) {
  console.log('DRY RUN (no submit). Pass --submit to submit.');
  await browser.close();
  process.exit(0);
}

await wf.evaluate(() => { document.querySelector('a.btnSubmit.workBtnIndex')?.click(); });
// wait until the confirm dialog or verify-code box actually appears
let confirmed = null;
for (let attempt = 0; attempt < 20 && !confirmed; attempt++) {
  await cp.waitForTimeout(500);
  for (const f of allFrames()) {
    if (f.url().includes('doHomeWorkNew')) continue;
    try {
      confirmed = await f.evaluate(() => {
        const wp = document.getElementById('workpop');
        const ok = document.getElementById('popok');
        if (wp && ok && getComputedStyle(wp).display !== 'none') { ok.click(); return 'workpop'; }
        const cs = document.querySelector('#confirmSubWin a.bluebtn');
        if (cs && cs.offsetParent !== null) { cs.click(); return 'confirmSubWin'; }
        return null;
      });
    } catch {}
    if (confirmed) break;
  }
}
// maybe verify code dialog
let needCode = await wf.evaluate(() => {
  const el = document.getElementById('inputCode');
  const wrapped = el ? (el.offsetParent !== null || (el.getBoundingClientRect().width > 0)) : false;
  return wrapped;
});
if (needCode) {
  const img = wf.locator('#workVerifyImg');
  await img.screenshot({ path: OUT + `/verify-${CHAPTER}.png` }).catch(() => {});
  console.log('VERIFY CODE REQUIRED; screenshot saved verify-' + CHAPTER + '.png');
  await browser.close();
  process.exit(2);
}
console.log('CONFIRM CLICKED:', confirmed || false);
await cp.waitForTimeout(9000);

// look for verify code again after confirm
needCode = await wf.evaluate(() => {
  const el = document.getElementById('inputCode');
  return el ? (el.offsetParent !== null || el.getBoundingClientRect().width > 0) : false;
}).catch(() => false);
if (needCode) {
  const img = wf.locator('#workVerifyImg');
  await img.screenshot({ path: OUT + `/verify-${CHAPTER}.png` }).catch(() => {});
  console.log('VERIFY CODE REQUIRED (2); screenshot saved');
  await browser.close();
  process.exit(2);
}

for (const f of allFrames()) {
  try {
    const u = f.url();
    if (u.includes('work/') || u.includes('doHomeWorkNew') || u.includes('selectWork') || u.includes('studentstudy')) {
      const t = (await f.locator('body').innerText()).replace(/\s+/g, ' ').trim();
      if (t) console.log('FRAME', u.slice(0, 110), '=>', t.slice(0, 500));
    }
  } catch {}
}
const stillTodo = await wf.evaluate(() => /待完成/.test(document.body.innerText || '')).catch(() => null);
if (stillTodo) console.log('SUBMIT INCOMPLETE: work still shows 待完成');
const lastPage = ctx.pages().slice(-1)[0] || cp;
await lastPage.screenshot({ path: OUT + `/quiz-${CHAPTER}-result.png`, fullPage: true }).catch(() => {});
fs.writeFileSync(OUT + `/quiz-${CHAPTER}-result.html`, await lastPage.content().catch(() => ''));
console.log('DONE');
await browser.close();
