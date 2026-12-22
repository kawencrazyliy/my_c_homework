import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { spawn } from 'node:child_process';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const PROFILE = ROOT + '/edge-profile';
const log = (...a) => console.log(`[${new Date().toISOString()}]`, ...a);

const ctx = await chromium.launchPersistentContext(PROFILE, {
  channel: 'msedge',
  headless: false,
  viewport: { width: 1440, height: 900 },
  locale: 'zh-CN',
  args: ['--disable-blink-features=AutomationControlled', '--no-first-run'],
});

let page = ctx.pages()[0] || await ctx.newPage();
await page.goto('https://hubs.hust.edu.cn/', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
log('LOGIN_WINDOW_OPENED ' + page.url());

// Step 1: wait for HUB login (up to 15 min)
const deadline = Date.now() + 15 * 60 * 1000;
let ok = false;
while (Date.now() < deadline) {
  await new Promise(r => setTimeout(r, 2000));
  for (const p of ctx.pages()) {
    let u = '';
    try { u = p.url(); } catch { continue; }
    if (u.startsWith('https://hubs.hust.edu.cn') && !/\/login/.test(u)) {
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

if (!ok) {
  log('LOGIN_TIMEOUT');
  await ctx.close();
  process.exit(1);
}

log('LOGIN_OK ' + page.url() + ' | ' + await page.title());
await ctx.storageState({ path: ROOT + '/state.json' });
log('STATE_SAVED_HUB');

// Step 2: smartcourse — click loginFn() on the mh landing page, then go to base
const sp = await ctx.newPage();
await sp.goto('https://smartcourse.hust.edu.cn/i-smartcourse/base', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
await sp.waitForTimeout(6000);
const isBase = (p) => {
  try {
    const u = p.url();
    if (u.includes('/i-smartcourse/base')) return true;
    return p.frames().some(f => f.url().includes('/i-smartcourse/base') || f.url().includes('frame_content'));
  } catch { return false; }
};
log('SMARTCOURSE_LANDING ' + sp.url() + ' | ' + await sp.title() + ' | base=' + isBase(sp));

if (!isBase(sp) && !sp.url().includes('/i-smartcourse/base')) {
  const lf = sp.locator('div[onclick="loginFn()"]').first();
  const hasLf = await lf.count().catch(() => 0);
  if (hasLf) {
    await lf.click({ timeout: 8000 }).catch(e => log('CLICK_LOGIN_ERR ' + e.message.slice(0, 100)));
    log('CLICKED_LOGIN_FN');
    await sp.waitForTimeout(12000);
    log('AFTER_LOGIN ' + sp.url().slice(0, 140) + ' | ' + await sp.title());
    const txt = await sp.evaluate(() => document.body.innerText.slice(0, 80)).catch(() => '');
    log('TEXT ' + txt.replace(/\s+/g, ' '));
  } else {
    log('NO_LOGIN_FN');
  }
  await ctx.storageState({ path: ROOT + '/state.json' });
  log('STATE_SAVED_MID');
  await sp.goto('https://smartcourse.hust.edu.cn/i-smartcourse/base', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
  await sp.waitForTimeout(8000);
}

let basePage = isBase(sp) ? sp : null;
if (!basePage) {
  const end = Date.now() + 30000;
  while (!basePage && Date.now() < end) {
    for (const p of ctx.pages()) if (isBase(p)) { basePage = p; break; }
    if (!basePage) await new Promise(r => setTimeout(r, 2000));
  }
}

if (!basePage) {
  log('BASE_NOT_REACHED ' + ctx.pages().map(p => p.url()).join(' ; ').slice(0, 600));
  await ctx.close();
  process.exit(1);
}

log('SMARTCOURSE_URL ' + basePage.url() + ' | ' + await basePage.title());
await ctx.storageState({ path: ROOT + '/state.json' });
log('STATE_SAVED_FINAL');
await ctx.close();

// Step 3: auto-start the gjaq video runner
const out = fs.openSync(ROOT + '/gjaq-runner-out.txt', 'w');
const err = fs.openSync(ROOT + '/gjaq-runner-err.txt', 'w');
const child = spawn(process.execPath, [ROOT + '/run-videos-gjaq.mjs'], {
  cwd: ROOT, detached: true, stdio: ['ignore', out, err], windowsHide: true,
});
child.unref();
log('GJAQ_RUNNER_STARTED pid=' + child.pid);
process.exit(0);
