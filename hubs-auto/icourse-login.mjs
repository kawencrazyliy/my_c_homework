import { chromium } from 'playwright-core';

const ROOT = 'D:/dsh-workspace/hubs-auto';
const PROFILE = ROOT + '/icourse-profile';
const STATE = ROOT + '/icourse163-state.json';
const URL0 = 'https://www.icourse163.org/spoc/learn/HUST-1486416181?tid=1488313494#/learn/content';

const out = (...a) => console.log(`[${new Date().toISOString()}]`, ...a);

const ctx = await chromium.launchPersistentContext(PROFILE, {
  channel: 'msedge',
  headless: false,
  viewport: { width: 1440, height: 900 },
  locale: 'zh-CN',
  args: ['--disable-blink-features=AutomationControlled', '--no-first-run'],
});

let page = ctx.pages()[0] || await ctx.newPage();
await page.goto(URL0, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e => out('GOTO ERR', e.message.slice(0, 120)));
await page.waitForTimeout(7000);
out('OPENED', page.url().slice(0, 160), '|', await page.title().catch(() => ''));

const isLogged = async (p) => {
  try {
    return await p.evaluate(() => {
      const t = document.body.innerText;
      if (/登录\s*\|\s*注册|登录\s*\|/.test(t.slice(0, 800))) return false;
      return t.includes('退出') || t.includes('我的课程') || /\/learn\//.test(location.href);
    });
  } catch { return false; }
};

if (!(await isLogged(page))) {
  await page.locator('.navLoginBtn').first().click({ timeout: 5000 }).catch(e => out('CLICK_LOGIN_ERR', e.message.slice(0, 80)));
  await page.waitForTimeout(2500);
  const wx = page.locator('a.third-link[data-log-data*="weixin"]').first();
  if (await wx.count().catch(() => 0)) {
    await wx.click({ timeout: 5000 }).catch(e => out('CLICK_WX_ERR', e.message.slice(0, 80)));
    out('CLICKED_WECHAT');
    await page.waitForTimeout(5000);
    out('PAGES', ctx.pages().map(p => p.url().slice(0, 120)).join(' ; '));
    const wp = ctx.pages().find(p => /weixin|open\.weixin|sns/i.test(p.url())) || ctx.pages()[ctx.pages().length - 1];
    await wp.screenshot({ path: ROOT + '/icourse-wechat-qr.png', timeout: 20000 }).catch(() => {});
    out('QR_PAGE', wp.url().slice(0, 140));
  } else {
    out('NO_WECHAT_LINK');
  }
}

let ok = await isLogged(page);
const deadline = Date.now() + 10 * 60 * 1000;
while (!ok && Date.now() < deadline) {
  await new Promise(r => setTimeout(r, 3000));
  ok = await isLogged(page);
}

if (!ok) {
  out('LOGIN_TIMEOUT');
  await ctx.close();
  process.exit(1);
}

out('LOGIN_OK');
await page.waitForTimeout(2000);
await page.goto(URL0, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
await page.waitForTimeout(8000);
out('LEARN_URL', page.url().slice(0, 160), '|', await page.title());
await ctx.storageState({ path: STATE });
out('STATE_SAVED');
await page.screenshot({ path: ROOT + '/icourse-learn.png', timeout: 20000 }).catch(() => {});
out('FRAMES', page.frames().map(f => f.url().slice(0, 120)).join(' || ').slice(0, 600));
out('BODY', (await page.evaluate(() => document.body.innerText.slice(0, 700)).catch(() => '')).replace(/\s+/g, ' '));
await ctx.close();
out('DONE');
process.exit(0);
