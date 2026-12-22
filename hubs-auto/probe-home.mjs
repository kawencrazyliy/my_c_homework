import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const page = await ctx.newPage();
try {
  await page.goto('https://hubs.hust.edu.cn/', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(2500);
  console.log('URL:', page.url());
  console.log('TITLE:', await page.title());
  const links = await page.$$eval('a', as => as.map(a => ({
    text: (a.innerText || a.textContent || '').trim().replace(/\s+/g, ' '),
    href: a.href || a.getAttribute('href')
  })).filter(x => x.href || x.text));
  console.log('LINKS:', JSON.stringify(links, null, 1));
  const body = (await page.locator('body').innerText()).replace(/\n{2,}/g, '\n').trim();
  console.log('BODY:\n' + body.slice(0, 1500));
  await page.screenshot({ path: 'home.png', fullPage: true });
  await page.context().storageState({ path: 'state.json' });
  console.log('SAVED state.json');
} catch (e) {
  console.error('ERROR:', e.message);
} finally {
  await browser.close();
}
