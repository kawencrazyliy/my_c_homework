import { chromium } from 'playwright-core';
import fs from 'node:fs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const STATE = ROOT + '/state.json';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ storageState: STATE, viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const page = await ctx.newPage();

const wanted = ['getMyLessons', 'toDoWorkNum', 'getUserRole', 'getCurriculumHistory', 'getCourseList', 'getCourseInfo'];
page.on('response', async r => {
  const u = r.url();
  if (wanted.some(w => u.includes(w))) {
    try {
      const body = await r.text();
      console.log('\n=== RESP', u.slice(0, 180));
      console.log(body.slice(0, 4000));
    } catch (e) { console.log('RESP_ERR', e.message); }
  }
});

await page.goto('https://smartcourse.hust.edu.cn/i-smartcourse/base', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(6000);
console.log('URL:', page.url(), '|', await page.title());

function dumpFrames(label) {
  console.log(`\n##### FRAMES (${label}) #####`);
  for (const f of page.frames()) {
    console.log('FRAME:', f.url());
  }
}
dumpFrames('initial');

// find frame with course text
let target = null;
for (const f of page.frames()) {
  try {
    const txt = await f.locator('body').innerText();
    console.log('\n--- FRAME TEXT', f.url(), '---\n' + txt.replace(/\s+/g, ' ').slice(0, 800));
    if (txt.includes('专业概论')) target = f;
  } catch (e) { console.log('FRAME_TXT_ERR', e.message); }
}

if (target) {
  console.log('\n>>> CLICKING 专业概论 in', target.url());
  const loc = target.getByText('专业概论').first();
  console.log('COUNT:', await loc.count());
  await loc.click({ timeout: 8000 }).catch(e => console.log('CLICK_ERR', e.message));
  await page.waitForTimeout(7000);
  dumpFrames('after click');
  for (const f of page.frames()) {
    try {
      const txt = (await f.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 1000);
      if (txt) console.log('\n--- FRAME TEXT AFTER ---', f.url(), '\n' + txt);
    } catch {}
  }
  await page.screenshot({ path: ROOT + '/sc-course.png', fullPage: true });
  fs.writeFileSync(ROOT + '/sc-course.html', await page.content());
  await page.waitForTimeout(2000);
} else {
  console.log('NO FRAME WITH COURSE TEXT');
}

await ctx.storageState({ path: STATE });
await browser.close();
