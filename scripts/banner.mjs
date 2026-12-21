/* Shoots the landing scene of akishai.com at the current Toronto hour, so the profile's banner shows the valley the site is
   showing right now. The words and controls are hidden; only the land and sky are kept, cropped to a wide strip.
   Usage: node scripts/banner.mjs [out.jpg] [--t 12.5] [--url http://127.0.0.1:4321]
   In CI it uses Playwright's bundled Chromium; locally it falls back to the installed Chrome through playwright-core. */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const out = args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--t' && args[args.indexOf(a) - 1] !== '--url') || 'banner.jpg';
const url = opt('url', 'https://akishai.com');

/* the hour in Toronto, as the site's ?t= takes it (decimal hours) */
const toronto = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date()).map((x) => [x.type, x.value])); return (+p.hour % 24) + (+p.minute) / 60; };
const t = +opt('t', toronto().toFixed(2));

const W = 1600, H = 900, CROP = { x: 0, y: 200, width: W, height: 700 };
const flags = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
let browser;
try { const { chromium } = await import('playwright'); browser = await chromium.launch({ headless: true, args: flags }); }
catch { const { chromium } = await import('playwright-core'); browser = await chromium.launch({ channel: 'chrome', headless: true, args: flags }); }

const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
const page = await ctx.newPage();
await page.goto(`${url}/?t=${t}`, { waitUntil: 'load' });
await page.addStyleTag({ content: '#header,.hero-title,.hero-links,#timepanel,#cursor-light,#contact-card{visibility:hidden!important}' });
await page.waitForFunction(() => document.body.classList.contains('settled'), null, { timeout: 15000 }).catch(() => {});
await page.waitForTimeout(3000);
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
await page.screenshot({ path: out, type: 'jpeg', quality: 86, clip: CROP });
await browser.close();
console.log(`banner at t=${t} → ${out}`);
