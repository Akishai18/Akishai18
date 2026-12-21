/* Renders README.md the way GitHub will: through GitHub's own markdown endpoint, inside GitHub's stylesheet, in both
   themes, at the width of the profile page's README column. Screenshots land in .preview/. Run `pnpm preview`. */
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, '.preview');
fs.mkdirSync(OUT, { recursive: true });
const md = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
const { execFileSync } = await import('node:child_process'); execFileSync('node', [path.join(ROOT, 'scripts/scene.mjs'), path.join(OUT, 'banner.svg')]);
const res = await fetch('https://api.github.com/markdown', { method: 'POST', headers: { accept: 'application/vnd.github+json', 'content-type': 'application/json' }, body: JSON.stringify({ text: md, mode: 'gfm', context: 'Akishai18/Akishai18' }) });
if (!res.ok) { console.error('markdown api', res.status, await res.text()); process.exit(1); }
let html = await res.text();
/* GitHub's renderer leaves relative asset paths alone; point them at the working copy. Through `/raw/` links use the branch. */
html = html.replace(/(src|srcset)="(?:\.\/)?assets\//g, `$1="file://${ROOT}/assets/`);
/* the live banner lives on the `banner` branch; preview the local shot when there is one */
html = html.replace(/https:\/\/raw\.githubusercontent\.com\/Akishai18\/Akishai18\/banner\/banner\.svg/g, `file://${OUT}/banner.svg`);
fs.writeFileSync(path.join(OUT, 'readme.html'), html);

const width = +(process.env.W || 896);
const page = (theme) => `<!doctype html><meta charset="utf-8"><meta name="color-scheme" content="${theme}">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/github-markdown-css/5.8.1/github-markdown-${theme}.min.css">
<style>body{margin:0;background:${theme === 'dark' ? '#0d1117' : '#fff'};display:grid;justify-content:center;padding:24px}
.box{width:${width}px;border:1px solid ${theme === 'dark' ? '#3d444d' : '#d1d9e0'};border-radius:6px;padding:32px;box-sizing:border-box;background:${theme === 'dark' ? '#0d1117' : '#fff'}}
.markdown-body{font-size:16px}</style>
<div class="box"><article class="markdown-body">${html}</article></div>`;

const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const theme of ['dark', 'light']) {
  const f = path.join(OUT, `${theme}.html`); fs.writeFileSync(f, page(theme));
  const ctx = await browser.newContext({ viewport: { width: width + 48, height: 900 }, deviceScaleFactor: 2, colorScheme: theme });
  const p = await ctx.newPage(); await p.goto('file://' + f, { waitUntil: 'networkidle' }); await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(OUT, `${theme}.png`), fullPage: true }); await ctx.close();
  console.log('wrote .preview/' + theme + '.png');
}
await browser.close();
