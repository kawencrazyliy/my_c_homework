import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { openCourse, toToc, readPending } from './pending.mjs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const ids = process.argv.slice(2).filter(a => /^\d+$/.test(a));
const { browser, cp } = await openCourse();
let toc = await toToc(cp);
const pending = await readPending(toc);
const pendingMap = new Map(pending.rows.map(r => [r.id, r]));
console.log('PENDING', pending.total, pending.chapters);

const summary = [];
for (const id of ids) {
  const info = pendingMap.get(id);
  const title = info ? info.title : '';
  const row = { id, title, pdf: [], quiz: null, err: null };
  try {
    // click chapter in toc
    if (!toc || toc.isDetached()) toc = await toToc(cp);
    await toc.locator('#cur' + id).click({ timeout: 8000 });
    await cp.waitForTimeout(9000);
    const ss = cp.frames().find(f => f.url().includes('/mycourse/studentstudy'));
    if (!ss) throw new Error('no studentstudy frame');
    // wait cards
    let cards = cp.frames().find(f => f.url().includes('/knowledge/cards'));
    for (let i = 0; i < 15 && !cards; i++) { await cp.waitForTimeout(1000); cards = cp.frames().find(f => f.url().includes('/knowledge/cards')); }
    await cp.waitForTimeout(2000);
    // PDF finish
    for (const f of cp.frames()) {
      if (!f.url().includes('/ananas/modules/pdf/')) continue;
      try {
        const st = await f.evaluate(() => {
          const ct = window.frameElement.closest('.ans-attach-ct');
          const done = ct && ct.classList.contains('ans-job-finished');
          let data = {}; try { data = Ext.decode(window.frameElement.getAttribute('data')); } catch (e) {}
          if (done) return { done: true, name: data.name };
          try { finishJob(); } catch (e) { return { done: false, err: String(e), name: data.name }; }
          return { done: true, called: true, name: data.name };
        });
        row.pdf.push(st);
      } catch (e) { row.pdf.push({ err: String(e).slice(0, 100) }); }
    }
    if (row.pdf.length) await cp.waitForTimeout(2500);
    // quiz
    let wf = cp.frames().find(f => f.url().includes('work/doHomeWorkNew'));
    const isSelect = () => cp.frames().find(f => f.url().includes('selectWorkQuestionYiPiYue'));
    if (!wf && !isSelect()) {
      const tab = ss.getByText('练习题', { exact: true });
      if (await tab.count()) {
        await tab.first().click({ timeout: 8000 }).catch(e => row.tabErr = e.message.slice(0, 80));
        for (let i = 0; i < 15 && !wf && !isSelect(); i++) { await cp.waitForTimeout(1000); wf = cp.frames().find(f => f.url().includes('work/doHomeWorkNew')); }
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
          const stemHtml = stemClone ? stemClone.innerHTML.slice(0, 4000) : '';
          const q = { qid, num, type: typeLabel, stem, stemHtml };
          if (/单选|多选/.test(typeLabel)) {
            q.options = [...root.querySelectorAll('li[onclick*="addChoice"], li[onclick*="addMultipleChoice"]')].map(li => ({
              letter: li.querySelector('.num_option, .num_option_dx')?.getAttribute('data') || '',
              text: (li.querySelector('a.fl.after')?.innerText || li.querySelector('a')?.innerText || '').replace(/\s+/g, ' ').trim()
            }));
          } else if (/填空/.test(typeLabel)) {
            q.blanks = [...root.querySelectorAll('.blankItemDiv')].map((bd, i) => ({
              idx: i + 1,
              editorId: bd.querySelector('textarea')?.id || ('answerEditor' + qid + (i + 1)),
              textareaName: bd.querySelector('textarea')?.name || ''
            }));
            q.tkSize = root.querySelector('input[name^="tiankongsize"]')?.value || '';
          }
          out.push(q);
        }
        const head = document.querySelector('.workTitle, .Zy_TItle')?.innerText || '';
        return { out, head: head.replace(/\s+/g, ' ').slice(0, 120), url: location.href };
      });
      const f = ROOT + `/quiz-${id}.json`;
      fs.writeFileSync(f, JSON.stringify({ chapter: id, title, workId: new URL(data.url).searchParams.get('workId'), extractedAt: new Date().toISOString(), questions: data.out }, null, 2));
      fs.writeFileSync(ROOT + `/quiz-${id}.html`, await wf.content());
      row.quiz = { qcount: data.out.length, file: f, url: data.url.slice(0, 160), head: data.head };
      console.log('QUIZ', id, JSON.stringify(row.quiz));
    } else if (isSelect()) {
      row.quiz = { done: true };
      console.log('QUIZ', id, 'already completed');
    } else {
      row.quiz = { missing: true };
      console.log('QUIZ', id, 'no work frame');
      fs.writeFileSync(ROOT + `/studentstudy-${id}.html`, await ss.content().catch(() => ''));
    }
    await cp.screenshot({ path: ROOT + `/finish-${id}.png` }).catch(() => {});
  } catch (e) {
    row.err = String(e).slice(0, 200);
    console.log('ERR', id, row.err);
  }
  summary.push(row);
}
fs.writeFileSync(ROOT + '/finish-summary.json', JSON.stringify(summary, null, 1));
console.log('SUMMARY:', JSON.stringify(summary.map(r => ({ id: r.id, title: r.title, pdf: r.pdf.length, quiz: r.quiz && (r.quiz.qcount ?? (r.quiz.done ? 'done' : 'missing')), err: r.err }))));
await browser.close();
