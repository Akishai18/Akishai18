/* Draws the README's pieces as SVG files, in the site's own type and palette, one light and one dark copy of each.
   GitHub strips CSS from a README, so every styled piece is an image; text is converted to paths so no font needs to load.
   Run `pnpm gen` after editing the lists below. */
import opentype from 'opentype.js';
import * as si from 'simple-icons';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'assets');
fs.mkdirSync(OUT, { recursive: true });

const font = (n) => { const b = fs.readFileSync(path.join(ROOT, 'scripts/fonts', n + '.ttf')); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const F = { hand: font('nycd'), poster: font('league-gothic-100'), sign: font('jost-500'), signBook: font('jost-400') };

/* text as a path; `track` is letter-spacing in em, as in the site's CSS */
const text = (f, s, x, y, size, track = 0) => ({ d: f.getPath(s, x, y, size, { kerning: true, letterSpacing: track }).toPathData(2), w: f.getAdvanceWidth(s, size, { kerning: true, letterSpacing: track }) });
const r2 = (n) => Math.round(n * 100) / 100;

/* colour: GitHub's two page grounds, the site's ink and signal colours */
const mix = (a, b, t) => { const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); const A = h(a), B = h(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const RULE = '#ff6b3d', LAMP = '#ffcb52', ON_LAMP = '#1a0f00';
const THEMES = {
  light: { ink: '#2b0b27', hey: '#b44725', rule: '#d85c33', ground: '#ffffff' },
  dark: { ink: '#f4f1fb', hey: '#ff9b72', rule: RULE, ground: '#0d1117' },
};
const write = (name, svg) => fs.writeFileSync(path.join(OUT, name), svg.replace(/\n\s*/g, '') + '\n');

/* the site's wear texture, used as a luminance mask over the name (base.css .worn, tokens.css --wear) */
const WEAR = `<filter id="wf" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="3" seed="3" stitchTiles="stitch"/>
  <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  7 0 0 0 -2.55" result="a"/>
  <feTurbulence type="fractalNoise" baseFrequency=".45" numOctaves="3" seed="9" stitchTiles="stitch"/>
  <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  9 0 0 0 -2.75" result="b"/>
  <feComposite in="a" in2="b" operator="arithmetic" k2="1" k3="1"/></filter>`;

/* ---- the header: the landing's hero head, measured from the live site at 1440×900 and kept in units of the name's size ---- */
function hero(theme) {
  const T = THEMES[theme], N = 96, pad = 8;
  const hey = text(F.hand, 'Hey, I’m', pad + .03 * N, pad + .44 * N, .43 * N, .015);
  const nm = text(F.poster, 'AKISHAI', pad, pad + 1.387 * N, N, .03);
  const w = r2(nm.w - .03 * N), ruleY = r2(pad + 1.58 * N), W = r2(w + 2 * pad), H = r2(ruleY + 2 + pad);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Hey, I’m Akishai">
  <defs>${WEAR}<mask id="wear" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff" filter="url(#wf)"/></mask></defs>
  <path d="${hey.d}" fill="${T.hey}"/>
  <path d="${nm.d}" fill="${T.ink}" mask="url(#wear)"/>
  <rect x="${pad}" y="${ruleY}" width="${w}" height="2" rx="1" fill="${T.rule}"/></svg>`;
}

/* ---- buttons: the landing's link discs, with a label. Icons are the site's own (src/components/icons) ---- */
const ICONS = {
  site: { vb: 48, body: (c, g) => `<path fill="${c}" fill-rule="evenodd" d="M8.5 12.5 L24 3 L39.5 12.5 H33.5 V19.4 Q33.5 24 35.07 28.6 L41 46 H36.4 L33.6 37.8 H14.4 L11.6 46 H7 L12.93 28.6 Q14.5 24 14.5 19.4 V12.5 Z M19.1 24 H28.9 L32.65 35 H15.35 Z"/><rect x="16.8" y="15" width="14.4" height="5.2" fill="${g}"/><rect x="20.87" y="15" width="1.1" height="5.2" fill="${c}"/><rect x="26.03" y="15" width="1.1" height="5.2" fill="${c}"/>` },
  github: { vb: 16, body: (c) => `<path fill="${c}" d="M8 0c4.42 0 8 3.58 8 8a8.01 8.01 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27s-1.36.09-2 .27c-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8"/>` },
  linkedin: { vb: 24, body: (c) => `<path fill="${c}" d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V21h-4v-5.1c0-1.22-.02-2.78-1.7-2.78-1.7 0-1.96 1.33-1.96 2.7V21h-4z"/>` },
  mail: { vb: 24, body: (c) => `<g fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.8 6.6 12 12.8l8.2-6.2"/></g>` },
  resume: { vb: 24, body: (c) => `<path fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>` },
  x: { vb: 24, body: (c) => `<path fill="${c}" d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.78zm-1.08 16.2h1.7L7.4 4.73H5.58z"/>` },
};

export const BUTTONS = [
  { id: 'linkedin', label: 'LinkedIn', icon: 'linkedin', href: 'https://linkedin.com/in/akishai' },
  { id: 'resume', label: 'Résumé', icon: 'resume', href: 'https://akishai.com/resume.pdf' },
  { id: 'site', label: 'akishai.com', href: 'https://akishai.com' },
  { id: 'email', label: 'Email', icon: 'mail', href: 'mailto:akishais18@gmail.com' },
  { id: 'x', label: '', icon: 'x', href: 'https://x.com/Akishai_S' },
];

function button(theme, b) {
  const T = THEMES[theme], H = 32, padL = 13, padR = 15, ic = 15, gap = 8, fs = 13;
  const ink = b.lit ? ON_LAMP : T.ink, lbl = text(F.sign, b.label, 0, 0, fs, .02), disc = !b.label;
  const I = b.icon ? ICONS[b.icon] : null, k = I ? ic / I.vb : 1, padL2 = I ? padL : padR;
  const W = disc ? H : r2(padL2 + (I ? ic + gap : 0) + lbl.w + padR), tx = padL2 + (I ? ic + gap : 0), ty = H / 2 + fs * .34, ix = disc ? (H - ic) / 2 : padL;
  const shell = b.lit ? `<rect width="${W}" height="${H}" rx="${H / 2}" fill="${LAMP}"/>`
    : `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="${H / 2 - .5}" fill="${T.ink}" fill-opacity=".07" stroke="${T.ink}" stroke-opacity=".42"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${b.label || b.id}">
  ${shell}${I ? `<g transform="translate(${ix} ${(H - ic) / 2}) scale(${r2(k)})">${I.body(ink, LAMP)}</g>` : ''}
  ${disc ? '' : `<path transform="translate(${tx} ${r2(ty)})" d="${lbl.d}" fill="${ink}"/>`}</svg>`;
}

/* ---- tech badges: the résumé's four lines, one uniform badge each, brand glyph from Simple Icons where one exists ---- */
export const TECH = [
  ['Languages', [['Python', 'python'], ['C++', 'cplusplus'], ['C', 'c'], ['TypeScript', 'typescript'], ['JavaScript', 'javascript'], ['Java', 'openjdk'], ['Elixir', 'elixir'], ['SQL', 'mysql'], ['PHP', 'php'], ['HTML', 'html5'], ['CSS', 'css']]],
  ['Web & Frameworks', [['React', 'react'], ['Next.js', 'nextdotjs'], ['Node.js', 'nodedotjs'], ['Flask', 'flask'], ['FastAPI', 'fastapi'], ['Laravel', 'laravel'], ['Tailwind', 'tailwindcss'], ['REST APIs'], ['GraphQL', 'graphql'], ['Vue.js', 'vuedotjs']]],
  ['ML & AI', [['PyTorch', 'pytorch'], ['Scikit-Learn', 'scikitlearn'], ['TensorFlow', 'tensorflow'], ['XGBoost'], ['Fine-Tuning'], ['RAG'], ['Hugging Face', 'huggingface'], ['MCP', 'modelcontextprotocol'], ['MLflow', 'mlflow'], ['NumPy', 'numpy'], ['Pandas', 'pandas']]],
  ['Systems & Tools', [['Linux', 'linux'], ['Git', 'git'], ['Docker', 'docker'], ['GCP', 'googlecloud'], ['Databricks', 'databricks'], ['PySpark', 'apachespark'], ['Delta Lake'], ['Redis', 'redis'], ['CI/CD', 'githubactions'], ['PostgreSQL', 'postgresql'], ['Claude Code', 'claude']]],
];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export const KICKERS = [];
const slug = (s) => s.replace(/\+/g, 'p').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/* a brand colour that would vanish into the page ground falls back to the ink */
const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const glyphColor = (theme, hex) => { const L = lum(hex); return theme === 'dark' ? (L < .05 ? THEMES.dark.ink : hex) : (L > .6 ? THEMES.light.ink : hex); };

function badge(theme, [label, icon]) {
  const T = THEMES[theme], H = 24, fs = 11.5, padL = icon ? 9 : 11, padR = 11, ic = 12, gap = 6;
  const lbl = text(F.sign, label, 0, 0, fs, .02), I = icon ? si['si' + icon[0].toUpperCase() + icon.slice(1)] : null;
  if (icon && !I) throw new Error('no icon ' + icon);
  const W = r2(padL + (I ? ic + gap : 0) + lbl.w + padR), tx = padL + (I ? ic + gap : 0), ty = H / 2 + fs * .34;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
  <rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="6" fill="${T.ink}" fill-opacity=".06" stroke="${T.ink}" stroke-opacity=".3"/>
  ${I ? `<path transform="translate(${padL} ${(H - ic) / 2}) scale(${r2(ic / 24)})" d="${I.path}" fill="${glyphColor(theme, '#' + I.hex)}"/>` : ''}
  <path transform="translate(${tx} ${r2(ty)})" d="${lbl.d}" fill="${T.ink}"/></svg>`;
}

/* a section heading in the poster voice: League Gothic, with the hero's rule under it */
function heading(theme, label) {
  const T = THEMES[theme], fs = 30, lbl = text(F.poster, label.toUpperCase(), 0, 0, fs, .03), W = r2(lbl.w + 2), H = 42;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
  <path transform="translate(0 ${fs * .86})" d="${lbl.d}" fill="${T.ink}"/>
  <rect x="0" y="${H - 3}" width="${W}" height="2" rx="1" fill="${T.rule}"/></svg>`;
}
export const HEADINGS = ['A Little About Me', 'Technologies & Tools'];
/* the row label: the site's kicker, small caps with a short orange tick */
function kicker(theme, label) {
  const T = THEMES[theme], fs = 11, up = label.toUpperCase(), lbl = text(F.sign, up, 0, 0, fs, .14), H = 18, tick = 14, gap = 8;
  const W = r2(tick + gap + lbl.w + 2);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
  <rect x="0" y="${H / 2 - 1}" width="${tick}" height="2" rx="1" fill="${T.rule}"/>
  <path transform="translate(${tick + gap} ${r2(H / 2 + fs * .34)})" d="${lbl.d}" fill="${T.ink}" fill-opacity=".72"/></svg>`;
}

for (const theme of Object.keys(THEMES)) {
  write(`hero-${theme}.svg`, hero(theme));
  for (const b of BUTTONS) write(`btn-${b.id}-${theme}.svg`, button(theme, b));
  for (const k of KICKERS) write(`k-${slug(k)}-${theme}.svg`, kicker(theme, k));
  for (const h of HEADINGS) write(`h-${slug(h)}-${theme}.svg`, heading(theme, h));
  for (const [row, items] of TECH) { write(`k-${slug(row)}-${theme}.svg`, kicker(theme, row)); for (const it of items) write(`t-${slug(it[0])}-${theme}.svg`, badge(theme, it)); }
}
const ASSET_BASE = 'https://akishai.com/gh/'; /* akishai.com proxies the assets dir; GitHub then camo-proxies them, so visitors never hit raw.githubusercontent.com */
const pic = (base, alt) => `<picture><source media="(prefers-color-scheme: dark)" srcset="${ASSET_BASE}${base}-dark.svg"><img src="${ASSET_BASE}${base}-light.svg" alt="${esc(alt)}"></picture>`;
const block = TECH.map(([row, items]) => `<p>\n  ${pic('k-' + slug(row), row)}<br>\n${items.map((it) => '  ' + pic('t-' + slug(it[0]), it[0])).join('\n')}\n</p>`).join('\n\n');
const R = path.join(ROOT, 'README.md'), md = fs.readFileSync(R, 'utf8'), a = md.indexOf('<!-- tech -->'), b = md.indexOf('<!-- /tech -->');
if (a >= 0 && b > a) fs.writeFileSync(R, md.slice(0, a + 13) + '\n' + block + '\n' + md.slice(b));
console.log('wrote', fs.readdirSync(OUT).filter((f) => f.endsWith('.svg')).length, 'svgs to assets/');
