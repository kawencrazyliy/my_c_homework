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

// --- Step 1: wait for HUB login (up to 15 min) ---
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
  console.log('LOGIN_TIMEOUT');
  await ctx.close();
  process.exit(1);
}

console.log('LOGIN_OK ' + page.url() + ' | ' + await page.title());

// Save immediately after HUB login so a later failure still keeps the SSO session.
await ctx.storageState({ path: ROOT + '/state.json' });
console.log('STATE_SAVED_HUB');

// --- Step 2: open the course platform in the same session ---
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
console.log('SMARTCOURSE_LANDING ' + sp.url() + ' | ' + await sp.title() + ' | base=' + isBase(sp));

if (!isBase(sp)) {
  // Try clicking a visible "登录" link; it may open the CAS SSO login / redirect.
  const clicked = await sp.getByText('登录', { exact: true }).first().click({ timeout: 8000 })
    .then(() => { console.log('CLICKED_LOGIN_LINK'); return true; })
    .catch(e => { console.log('CLICK_LOGIN_ERR ' + e.message.slice(0, 120)); return false; });
  if (clicked) await sp.waitForTimeout(5000);
}

const end = Date.now() + 90000;
let basePage = isBase(sp) ? sp : null;
while (!basePage && Date.now() < end) {
  for (const p of ctx.pages()) {
    if (isBase(p)) { basePage = p; break; }
  }
  if (basePage) break;
  await new Promise(r => setTimeout(r, 2000));
}

if (basePage) {
  console.log('SMARTCOURSE_URL ' + basePage.url() + ' | ' + await basePage.title());
  await new Promise(r => setTimeout(r, 2500));
  await ctx.storageState({ path: ROOT + '/state.json' });
  console.log('STATE_SAVED');
  await basePage.screenshot({ path: ROOT + '/relogin-smartcourse.png' }).catch(() => {});
  console.log('DONE');
} else {
  console.log('SMARTCOURSE_BASE_NOT_REACHED ' + ctx.pages().map(p => p.url()).join(' ; '));
}
await ctx.close();
process.exit(0);
