import { chromium } from 'playwright-core';
import fs from 'node:fs';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const PROFILE = ROOT + '/edge-profile';

const ctx = await chromium.launchPersistentContext(PROFILE, {
  channel: 'msedge',
  headless: false,
  viewport: { width: 1440, height: 900 },
  locale: 'zh-CN',
  args: ['--disable-blink-features=AutomationControlled', '--no-first-run'],
});

let page = ctx.pages()[0] || await ctx.newPage();
await page.goto('https://hubs.hust.edu.cn/', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
console.log('LOGIN_WINDOW_OPENED ' + page.url());

const deadline = Date.now() + 15 * 60 * 1000;
let ok = false;
while (Date.now() < deadline) {
  await new Promise(r => setTimeout(r, 2000));
  for (const p of ctx.pages()) {
    let u = '';
    try { u = p.url(); } catch { continue; }
    if (u.startsWith('https://hubs.hust.edu.cn') && !/\/login/.test(u) && !/pass\.hust\.edu\.cn/.test(u)) {
      await new Promise(r => setTimeout(r, 2500));
      const u2 = p.url();
      if (u2.startsWith('https://hubs.hust.edu.cn') && !/\/login/.test(u2)) {
        ok = true;
        page = p;
        break;
      }
    }
  }
  if (ok) break;
}

if (ok) {
  console.log('LOGIN_OK ' + page.url() + ' | ' + await page.title());
  await new Promise(r => setTimeout(r, 2000));
  await ctx.storageState({ path: ROOT + '/state.json' });
  console.log('STATE_SAVED');
  try {
    const html = await page.content();
    fs.writeFileSync(ROOT + '/after-login.html', html);
    await page.screenshot({ path: ROOT + '/after-login.png', fullPage: true });
    console.log('AFTER_LOGIN_DUMPED');
  } catch (e) {
    console.log('DUMP_ERR ' + e.message);
  }
  await ctx.close();
  process.exit(0);
} else {
  console.log('LOGIN_TIMEOUT');
  await ctx.close();
  process.exit(1);
}
