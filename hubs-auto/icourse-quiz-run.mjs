import { chromium } from 'playwright-core';
import fs from 'node:fs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const quizId = process.argv[2];
if (!quizId) { console.log('usage: node icourse-quiz-run.mjs <quizId>'); process.exit(1); }
const ANS_FILE = `${ROOT}/icourse-answers-${quizId}.json`;
const Q_FILE = `${ROOT}/icourse-quiz-${quizId}-questions.json`;
const T_FILE = `${ROOT}/icourse-quiz-${quizId}-questions.txt`;
const LOG = `${ROOT}/icourse-quiz-run-${quizId}.log`;
const log = (...a) => { const l = `[${new Date().toISOString()}] ${a.join(' ')}`; console.log(l); try { fs.appendFileSync(LOG, l + '\n'); } catch {} };
try { fs.unlinkSync(ANS_FILE); } catch {}

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ storageState: ROOT + '/icourse163-state.json', viewport: { width: 1440, height: 1000 }, locale: 'zh-CN' });
const page = await ctx.newPage();
const cleanModals = async () => {
  for (let k = 0; k < 8; k++) {
    const b = page.locator('.ux-modal-btn').filter({ hasText: /^确定$/ }).first();
    if (await b.isVisible().catch(() => false)) {
      const t = await page.locator('.ux-modal_content_content').first().innerText().catch(() => '');
      log('MODAL', t.replace(/\s+/g, ' ').slice(0, 80));
      await b.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(400);
    } else break;
  }
};

await page.goto(`https://www.icourse163.org/spoc/learn/HUST-1486416181?tid=1488313494#/learn/quiz?id=${quizId}`, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e => log('GOTO ERR', e.message.slice(0, 80)));
await page.waitForTimeout(6000);
await cleanModals();
let body = await page.evaluate(() => document.body.innerText);

if (body.includes('开始测验')) {
  const agree = page.locator('.j-agree').first();
  if (await agree.count()) { await agree.check({ timeout: 3000 }).catch(async () => { await agree.click().catch(() => {}); }); }
  await page.waitForTimeout(600);
  await page.locator('.j-startBtn').first().click({ timeout: 5000 }).catch(e => log('START ERR', e.message.split('\n')[0]));
  log('STARTED QUIZ', quizId);
  await page.waitForTimeout(6000);
  await cleanModals();
} else if (body.includes('提交答案')) {
  log('RESUMED ATTEMPT', quizId);
} else {
  log('UNEXPECTED PAGE TEXT', body.replace(/\s+/g, ' ').slice(0, 300));
}

// wait for questions
let n = 0;
for (let k = 0; k < 30; k++) {
  n = await page.locator('.u-questionItem').count();
  if (n > 0) break;
  await page.waitForTimeout(1000);
}
if (!n) { log('NO QUESTIONS FOUND'); await browser.close(); process.exit(2); }
log('QUESTIONS COUNT', n);
log('COUNTDOWN', ((await page.evaluate(() => document.body.innerText)).match(/倒计时[^\n]*/) || ['?'])[0]);

const questions = await page.evaluate(() => [...document.querySelectorAll('.u-questionItem')].map((q, i) => {
  const stem = q.querySelector('.j-richTxt')?.innerText.trim() || '';
  const cate = q.querySelector('.j-qacate')?.innerText.replace(/\s+/g, ' ').trim() || '';
  const lis = [...q.querySelectorAll('li')].map(li => li.innerText.replace(/\s+/g, ' ').trim());
  const types = [...q.querySelectorAll('input')].map(inp => inp.type);
  const blanks = [...q.querySelectorAll('textarea,input[type=text]')].length;
  return { num: i + 1, cate, stem, lis, types, blanks };
}));
fs.writeFileSync(Q_FILE, JSON.stringify(questions, null, 1));
fs.writeFileSync(T_FILE, questions.map(q => `${q.num}. [${q.cate}]\n${q.stem}\n` + q.lis.map(l => '   ' + l).join('\n')).join('\n\n'));
log('QUESTIONS_DUMPED', Q_FILE);
log('WAITING_ANSWERS', ANS_FILE);

// wait for answers file from the agent (max ~26 min)
let ansRaw = null;
for (let k = 0; k < 780; k++) {
  if (fs.existsSync(ANS_FILE)) {
    try { ansRaw = JSON.parse(fs.readFileSync(ANS_FILE, 'utf8')); break; } catch (e) { /* maybe still writing */ }
  }
  await page.waitForTimeout(2000);
}
if (ansRaw === null) { log('NO ANSWERS FILE - ABORT'); await browser.close(); process.exit(3); }
const answers = Array.isArray(ansRaw) ? ansRaw : ansRaw.answers;
log('ANSWERS RECEIVED', JSON.stringify(answers));

await cleanModals();
for (let i = 0; i < questions.length; i++) {
  const a = answers[i];
  const q = page.locator('.u-questionItem').nth(i);
  const lis = q.locator('li');
  const cnt = await lis.count();
  const aStr = Array.isArray(a) ? a.join('') : String(a ?? '');
  if (questions[i].lis.length === 0) {
    // fill-in / subjective: type into textarea/inputs
    const ta = q.locator('textarea').first();
    if (await ta.count()) { await ta.fill(aStr, { timeout: 3000 }).catch(() => {}); log('FILL Q' + (i + 1), aStr.slice(0, 40)); }
    continue;
  }
  const letters = aStr.split('').filter(c => /[A-Z]/.test(c));
  for (const L of letters) {
    let idx = -1;
    for (let j = 0; j < cnt; j++) {
      const t = (await lis.nth(j).innerText().catch(() => '')).trim();
      if (t.startsWith(L + '.') || t.startsWith(L + '、') || t.startsWith(L + '．') || t.startsWith(L + '. ')) { idx = j; break; }
    }
    if (idx < 0) { log('NO OPTION MATCH Q' + (i + 1), 'letter', L); continue; }
    const input = lis.nth(idx).locator('input').first();
    const type = await input.getAttribute('type').catch(() => '');
    if (type === 'checkbox') {
      const isChecked = await input.isChecked().catch(() => false);
      if (!isChecked) { await lis.nth(idx).locator('label').first().click({ timeout: 2500 }).catch(async () => { await input.check({ force: true }).catch(() => {}); }); }
    } else if (type === 'radio') {
      await lis.nth(idx).locator('label').first().click({ timeout: 2500 }).catch(async () => { await input.check({ force: true }).catch(() => {}); });
    } else {
      await lis.nth(idx).click({ timeout: 2500 }).catch(() => {});
    }
    await page.waitForTimeout(350);
    await cleanModals();
  }
  log('FILLED Q' + (i + 1), aStr);
}
const checked = await page.evaluate(() => [...document.querySelectorAll('.u-questionItem')].map(q => [...q.querySelectorAll('input')].map((inp, idx) => inp.checked ? idx : -1).filter(x => x >= 0)));
log('CHECKED', JSON.stringify(checked));
await cleanModals();
await page.locator('.j-submitBtn').first().click({ timeout: 5000 }).catch(e => log('SUBMIT CLICK ERR', e.message.split('\n')[0]));
await page.waitForTimeout(1500);
const okTxt = page.locator('.j-ok-txt:visible').first();
const okVis = await okTxt.isVisible().catch(() => false);
log('OK VISIBLE', okVis);
if (okVis) await okTxt.click({ timeout: 3000 }).catch(e => log('OK CLICK ERR', e.message.split('\n')[0]));
await page.waitForTimeout(7000);
const fin = (await page.evaluate(() => document.body.innerText)).replace(/\n+/g, ' | ');
log('FINAL TAIL', fin.slice(-900));
await page.screenshot({ path: `${ROOT}/icourse-quiz-${quizId}-result.png` }).catch(() => {});
await page.content().then(h => fs.writeFileSync(`${ROOT}/icourse-quiz-${quizId}-result.html`, h)).catch(() => {});
await browser.close();
log('QUIZ RUNNER EXIT');
process.exit(0);
