/* A second valley for the banner: not a screenshot of the site but a new scene in its language. Flat layered ridges in the
   site's time-of-day palette, a bluff on the left, the lookout on a far peak, a river through the gap, the orb low behind
   the ridges with the clouds lit from it. Drawn as one SVG at the given hour; no browser needed.
   Usage: node scripts/scene.mjs [out.svg] [--t 12.5] */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const out = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--t') || 'banner.svg';
const toronto = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date()).map((x) => [x.type, x.value])); return (+p.hour % 24) + (+p.minute) / 60; };
const H = +opt('t', toronto().toFixed(2));

/* ---- the site's sky: keyframes by hour, blended with a smoothstep in OKLab (handoff/tokens.json) ---- */
const STOPS = [[0, 'night'], [4.6, 'night'], [5.6, 'dawn'], [6.8, 'sunrise'], [9, 'morning'], [11.75, 'noon'], [14.25, 'afternoon'], [16.75, 'golden'], [18.6, 'dusk'], [20.4, 'night'], [24, 'night']];
const KEYS = {
  night: { zenith: '#020b2e', mid: '#0a2a6e', horizon: '#0b3f8f', cloud: '#3aa9dc', cloudShade: '#14569e', orb: '#eef8fb', r1: '#1a5cb8', r2: '#0d3c8a', r3: '#3b1366', r4: '#2a0b52', r5: '#180536', ground: '#07032a', lake: '#2fd3e6', stars: 1, fog: .12 },
  dawn: { zenith: '#2a2466', mid: '#8a5c9e', horizon: '#f7b49a', cloud: '#ffd3c0', cloudShade: '#a76f98', orb: '#fff0e0', r1: '#c98fa6', r2: '#a8678f', r3: '#7d4479', r4: '#552a63', r5: '#33184a', ground: '#1a0c2e', lake: '#ffd6c8', stars: .3, fog: .5 },
  sunrise: { zenith: '#f2b9a4', mid: '#f9d3bd', horizon: '#fde5d3', cloud: '#fff4ec', cloudShade: '#f2c0aa', orb: '#fff6e6', r1: '#f3a07f', r2: '#ea7b56', r3: '#d4524a', r4: '#a8344d', r5: '#6e2045', ground: '#2a0e2c', lake: '#ffe6d8', stars: 0, fog: .3 },
  morning: { zenith: '#f3d48c', mid: '#f8e3ad', horizon: '#fcf0d2', cloud: '#fffaf0', cloudShade: '#f1d3a0', orb: '#fffbea', r1: '#f2b35a', r2: '#ec9437', r3: '#d9682e', r4: '#a9412f', r5: '#5e2233', ground: '#26101f', lake: '#fff4da', stars: 0, fog: .25 },
  noon: { zenith: '#a9dcc9', mid: '#cfeadb', horizon: '#eef6e2', cloud: '#ffffff', cloudShade: '#cfe3d3', orb: '#fffdf0', r1: '#e8c879', r2: '#e3ad4f', r3: '#9aa252', r4: '#4f7e5d', r5: '#24504f', ground: '#0f2129', lake: '#e9fbf4', stars: 0, fog: .12 },
  afternoon: { zenith: '#f8c9a8', mid: '#fcdcc2', horizon: '#fee9d7', cloud: '#fff6ee', cloudShade: '#f6cfb4', orb: '#fffaf0', r1: '#f6a062', r2: '#f07a3c', r3: '#dc4f36', r4: '#b22d3e', r5: '#6e1b3e', ground: '#2b0d2b', lake: '#fff0e2', stars: 0, fog: .12 },
  golden: { zenith: '#9c3f62', mid: '#e8795e', horizon: '#ffc98a', cloud: '#ffd2a0', cloudShade: '#c0607a', orb: '#ffe2a4', r1: '#e9705a', r2: '#cf4552', r3: '#a52d52', r4: '#6f1f4d', r5: '#43153d', ground: '#200a28', lake: '#ffd2a8', stars: .05, fog: .3 },
  dusk: { zenith: '#4532b0', mid: '#9b7fe0', horizon: '#f4cad8', cloud: '#ff8fb0', cloudShade: '#4a3a96', orb: '#fff4f0', r1: '#a291ec', r2: '#6d55dc', r3: '#4f31b0', r4: '#34197e', r5: '#1f0d55', ground: '#110838', lake: '#e6d4ff', stars: .55, fog: .28 },
};
const hex2 = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (c) => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4, gam = (c) => c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055;
const toLab = (h) => { const [r, g, b] = hex2(h).map(lin); const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; };
const toHex = ([L, a, b]) => { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3; const rgb = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]; return '#' + rgb.map((c) => Math.round(Math.max(0, Math.min(1, gam(c))) * 255).toString(16).padStart(2, '0')).join(''); };
export const mix = (a, b, t) => { const A = toLab(a), B = toLab(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function palette(h) { let i = 0; while (i < STOPS.length - 2 && h >= STOPS[i + 1][0]) i++; const [h0, k0] = STOPS[i], [h1, k1] = STOPS[i + 1], t = sstep(h0, h1, h), A = KEYS[k0], B = KEYS[k1], P = {}; for (const k in A) P[k] = typeof A[k] === 'number' ? A[k] + (B[k] - A[k]) * t : mix(A[k], B[k], t); return P; }
const P = palette(H);
const lift = (c, t) => mix(c, P.horizon, t);

/* ---- seeded shapes ---- */
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const W = 1600, HT = 700, fx = (n) => +n.toFixed(1);
/* a ridge: a base line with waves and a few peaks, closed to the bottom */
function ridge({ base, amp, freq, seed, peaks = [], x0 = -40, x1 = W + 40 }) {
  const r = rng(seed), ph = [r() * 7, r() * 7, r() * 7], pts = [];
  for (let x = x0; x <= x1; x += 8) { let y = base + amp * (Math.sin(x * freq + ph[0]) * .6 + Math.sin(x * freq * 2.3 + ph[1]) * .3 + Math.sin(x * freq * 5.1 + ph[2]) * .1);
    for (const [px, pw, ph2] of peaks) { const d = Math.abs(x - px) / pw; if (d < 1) y -= ph2 * (1 - d) * (1 - d * .35); }
    pts.push([x, y]); }
  return { pts, d: `M${x0} ${HT + 20} ` + pts.map(([x, y]) => `L${fx(x)} ${fx(y)}`).join(' ') + ` L${x1} ${HT + 20} Z`, at: (x) => { const i = Math.max(0, Math.min(pts.length - 1, Math.round((x - x0) / 8))); return pts[i][1]; } };
}
/* a pine: a narrow stack of three triangles, as on the site */
const pine = (x, by, h, w) => { const t = by - h, a = w / 2; return `M${fx(x)} ${fx(t)} L${fx(x + a * .55)} ${fx(t + h * .38)} L${fx(x + a * .3)} ${fx(t + h * .36)} L${fx(x + a * .8)} ${fx(t + h * .68)} L${fx(x + a * .5)} ${fx(t + h * .66)} L${fx(x + a)} ${fx(by)} L${fx(x - a)} ${fx(by)} L${fx(x - a * .5)} ${fx(t + h * .66)} L${fx(x - a * .8)} ${fx(t + h * .68)} L${fx(x - a * .3)} ${fx(t + h * .36)} L${fx(x - a * .55)} ${fx(t + h * .38)} Z`; };
function pinesOn(rg, seed, from, to, every, hmin, hmax, fill, skip = () => false) { const r = rng(seed); let d = ''; for (let x = from; x < to; x += every * (.6 + r() * .8)) { if (skip(x)) continue; const h = hmin + r() * (hmax - hmin); d += pine(x, rg.at(x) + 3, h, h * .42); } return `<path d="${d}" fill="${fill}"/>`; }
/* a cumulus: a bank of discs over a flat base, the underside shaded softly, as the old banner's clouds were */
function cloud(cx, cy, s, seed, k = 1) { const r = rng(seed); let top = ''; const n = 9 + Math.floor(r() * 5);
  for (let i = 0; i < n; i++) { const u = i / (n - 1), dx = (u - .5) * 2.4 * s * k, env = 1 - Math.pow(Math.abs(u - .5) * 2, 1.6) * .75, rr = s * (.3 + r() * .42) * env, dy = -rr * (.5 + r() * .5) * env; top += `<circle cx="${fx(cx + dx)}" cy="${fx(cy + dy)}" r="${fx(rr)}"/>`; }
  for (let i = 0; i < 4; i++) { const dx = (r() - .5) * 1.6 * s * k, rr = s * (.5 + r() * .3); top += `<circle cx="${fx(cx + dx)}" cy="${fx(cy - rr * .25)}" r="${fx(rr)}"/>`; }
  const base = `<rect x="${fx(cx - 1.25 * s * k)}" y="${fx(cy - s * .12)}" width="${fx(2.5 * s * k)}" height="${fx(s * .3)}" rx="${fx(s * .15)}"/>`;
  return `<g><clipPath id="cc${seed}"><g>${top}${base}</g></clipPath><g fill="${P.cloud}">${top}${base}</g><g clip-path="url(#cc${seed})"><rect x="${fx(cx - 3 * s * k)}" y="${fx(cy - s * .05)}" width="${fx(6 * s * k)}" height="${fx(s)}" fill="${P.cloudShade}" opacity=".5" filter="url(#soft)"/></g></g>`; }

/* ---- the orb: sun by day, moon by night, on one arc; it sits low so the ridges catch it ---- */
const day = H >= 6.2 && H < 19.2;
const q = day ? (H - 6.2) / 13 : (((H + 24 - 19.2) % 24) / 11);
const ox = 200 + q * (W - 400), oy = 530 - 250 * Math.pow(Math.sin(Math.PI * q), .6);
const orbR = day ? 46 : 54, glow = day ? sstep(.1, .3, Math.sin(Math.PI * q)) * .8 + .2 : .55;
/* a plain moon phase: days since a known new moon, the dark disc slid across the lit one */
const phase = (() => { const d = (Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5; return (d / 29.530588853) % 1; })();
const moonMask = `<mask id="mm"><rect x="${fx(ox - 70)}" y="${fx(oy - 70)}" width="140" height="140" fill="#fff"/><circle cx="${fx(ox + orbR * 2.2 * (phase < .5 ? -(1 - 2 * phase) : (2 * phase - 1)) * -1)}" cy="${fx(oy)}" r="${fx(orbR * 1.02)}" fill="#000"/></mask>`;

/* ---- the land ---- */
const far = ridge({ base: 455, amp: 26, freq: .006, seed: 11, peaks: [[1060, 250, 200], [1010, 60, 22], [1125, 70, 34], [1180, 90, 40], [760, 200, 60], [300, 240, 50], [600, 120, 24]] });
const midR = ridge({ base: 510, amp: 22, freq: .009, seed: 23, peaks: [[560, 180, 60], [1380, 240, 70], [60, 220, 40]] });
const lowR = ridge({ base: 560, amp: 18, freq: .012, seed: 37, peaks: [[400, 170, 48], [1250, 220, 55]] });
const nearR = ridge({ base: 650, amp: 14, freq: .016, seed: 41, peaks: [[1500, 300, 70]] });
/* the bluff: a block of rock on the left, its top sloping up to a prow, like the old banner's */
const bluff = `M-40 ${HT + 20} L-40 430 L60 418 L150 404 L240 386 L330 362 L410 340 L470 322 L510 318 L522 338 L508 370 L512 410 L490 440 L482 490 L462 530 L456 580 L438 630 L420 ${HT + 20} Z`;
const bluffShade = `M-40 ${HT + 20} L-40 478 L140 468 L320 452 L470 446 L482 490 L462 530 L456 580 L438 630 L420 ${HT + 20} Z`;
const bluffTop = `M-40 430 L60 418 L150 404 L240 386 L330 362 L410 340 L470 322 L510 318 L522 338 L508 370 L470 372 L380 384 L260 404 L120 428 L-40 446 Z`;
const outcrop = `M${W + 40} ${HT + 20} L${W + 40} 430 L1480 445 L1400 470 L1330 500 L1290 540 L1270 600 L1250 ${HT + 20} Z`;
/* the lookout on the far peak: a small cab on legs, the lit window the only constant */
const px = 1060, py = far.at(px) - 2;
/* the lit face: the side the orb is on, lifted; a shadow face on the other */
const lit = ox < px ? -1 : 1;
const face = (dir, t) => `<path d="M${fx(px)} ${fx(py + 2)} L${fx(px + dir * 60)} ${fx(far.at(px + dir * 60) - 6)} L${fx(px + dir * 150)} ${fx(far.at(px + dir * 150) + 10)} L${fx(px + dir * 110)} ${fx(far.at(px + dir * 110) + 60)} L${fx(px + dir * 40)} ${fx(far.at(px + dir * 40) + 50)} Z" fill="${t}"/>`;
const faces = face(lit, lift(P.r1, .34)) + face(-lit, mix(P.r1, P.r2, .45));
const lookout = `<g transform="translate(${fx(px)} ${fx(py)})"><path d="M-7 0 L-5 -22 L5 -22 L7 0 Z M-9 -22 L9 -22 L9 -36 L-9 -36 Z" fill="${P.r5}"/><path d="M-11 -36 L11 -36 L0 -41 Z" fill="${P.r5}"/><rect x="-7" y="-33" width="14" height="6" fill="#ffcb52"/><rect x="-1" y="-33" width="1.6" height="6" fill="${P.r5}"/><path d="M-5 -22 L-5 -4 M5 -22 L5 -4" stroke="${P.r5}" stroke-width="1.2"/></g>`;
const lampGlow = `<circle cx="${fx(px)}" cy="${fx(py - 30)}" r="38" fill="url(#lg)" opacity="${fx(.9 * (1 - sstep(6.6, 8, H)) * (1 - (1 - sstep(17.5, 19.5, H)) * (day ? 1 : 0)) + .15)}"/>`;
/* the river, through the gap below the low ridge, towards the viewer */
const river = `M820 ${fx(lowR.at(820) + 6)} C 790 600, 900 620, 860 650 S 760 690, 800 ${HT + 20} L 900 ${HT + 20} C 880 680, 940 650, 900 630 S 860 585, 880 ${fx(lowR.at(880) + 6)} Z`;
/* stars: a fixed field, up with the dark */
const sr = rng(2026); let stars = ''; for (let i = 0; i < 160; i++) { const x = sr() * W, y = Math.pow(sr(), 1.5) * 330, r = .5 + sr() * 1; stars += `<circle cx="${fx(x)}" cy="${fx(y)}" r="${fx(r)}" opacity="${fx(.25 + sr() * .6)}"/>`; }
/* the wire from the outcrop's posts, as the site strings from the tower */
const wire = `<path d="M1300 505 Q 1360 560 1420 520 T 1540 500" fill="none" stroke="${P.ground}" stroke-width="1.4"/><path d="M1300 505 L1300 470 M1420 520 L1420 486 M1540 500 L1540 462" stroke="${P.ground}" stroke-width="2.4"/>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${HT}" viewBox="0 0 ${W} ${HT}" role="img" aria-label="A valley at ${Math.floor(H)}:${String(Math.round((H % 1) * 60)).padStart(2, '0')} in Toronto: a fire lookout on a far peak, ridges, a river and the ${day ? 'sun' : 'moon'} low in the sky">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.zenith}"/><stop offset=".55" stop-color="${P.mid}"/><stop offset="1" stop-color="${P.horizon}"/></linearGradient>
  <radialGradient id="og"><stop offset="0" stop-color="${P.orb}" stop-opacity="${fx(.55 * glow)}"/><stop offset=".35" stop-color="${P.orb}" stop-opacity="${fx(.18 * glow)}"/><stop offset="1" stop-color="${P.orb}" stop-opacity="0"/></radialGradient>
  <radialGradient id="lg"><stop offset="0" stop-color="#ffcb52" stop-opacity=".45"/><stop offset="1" stop-color="#ffcb52" stop-opacity="0"/></radialGradient>
  <filter id="soft" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
  <linearGradient id="fog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.horizon}" stop-opacity="0"/><stop offset="1" stop-color="${P.horizon}" stop-opacity="${fx(P.fog * .9)}"/></linearGradient>
  ${day ? '' : moonMask}
</defs>
<rect width="${W}" height="${HT}" fill="url(#sky)"/>
<g fill="#eef4ff" opacity="${fx(P.stars)}">${stars}</g>
<circle cx="${fx(ox)}" cy="${fx(oy)}" r="${orbR * 4.2}" fill="url(#og)"/>
<circle cx="${fx(ox)}" cy="${fx(oy)}" r="${orbR}" fill="${P.orb}" ${day ? '' : 'mask="url(#mm)"'}/>
${cloud(230, 420, 95, 3, 1.3)}${cloud(1360, 400, 110, 5, 1.25)}${cloud(700, 445, 70, 7, 1.5)}${cloud(1010, 455, 58, 9, 1.1)}
<path d="${far.d}" fill="${lift(P.r1, .18)}"/>${faces}${lampGlow}${lookout}
<rect x="0" y="380" width="${W}" height="120" fill="url(#fog)"/>
<path d="${midR.d}" fill="${lift(P.r2, .08)}"/>
${pinesOn(midR, 51, 0, W, 26, 10, 18, mix(P.r2, P.r3, .6), (x) => x > 780 && x < 940)}
<path d="${lowR.d}" fill="${P.r3}"/>
<path d="${river}" fill="${P.lake}" opacity=".85"/>
${pinesOn(lowR, 53, 0, W, 22, 16, 30, mix(P.r3, P.r4, .6), (x) => x > 790 && x < 930)}
<path d="${nearR.d}" fill="${P.r4}"/>
${pinesOn(nearR, 57, 380, 1300, 30, 26, 48, mix(P.r4, P.r5, .7), (x) => x > 770 && x < 950)}
<path d="${bluff}" fill="${P.r5}"/><path d="${bluffTop}" fill="${mix(P.r5, P.r4, .45)}"/><path d="${bluffShade}" fill="${P.ground}" opacity=".6"/>
${pinesOn({ at: (x) => 432 - (x + 40) * .21 }, 61, -20, 470, 30, 26, 56, P.ground)}
<path d="${outcrop}" fill="${P.r5}"/>${wire}
${pinesOn({ at: (x) => 430 + (W - x) * .02 }, 63, 1470, W + 20, 40, 40, 80, P.ground)}
<path d="M-40 ${HT + 20} L-40 668 Q 400 650 800 672 T ${W + 40} 660 L${W + 40} ${HT + 20} Z" fill="${P.ground}"/>
</svg>`;
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, svg);
console.log(`scene at t=${H} → ${out} (${(svg.length / 1024).toFixed(0)} KB)`);
