/* A second valley for the banner: not a screenshot of the site but a new scene in its language. Flat layered ridges in the
   site's time-of-day palette, a bluff on the left, the lookout on a far peak, a river through the gap, the orb low behind
   the ridges with the clouds lit from it. Drawn as one SVG at the given hour; no browser needed. The SVG carries its own
   slow motion: clouds drift, stars twinkle, the lamp breathes.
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
const LAMP = '#ffcb52';

/* ---- seeded shapes ---- */
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const W = 1600, HT = 700, B = HT + 20, fx = (n) => +n.toFixed(1);
/* a ridge: a base line with waves and a few peaks, closed to the bottom */
function ridge({ base, amp, freq, seed, peaks = [], x0 = -40, x1 = W + 40, rough = 0 }) {
  const r = rng(seed), ph = [r() * 7, r() * 7, r() * 7], pts = [];
  for (let x = x0; x <= x1; x += 6) { let y = base + amp * (Math.sin(x * freq + ph[0]) * .6 + Math.sin(x * freq * 2.3 + ph[1]) * .3 + Math.sin(x * freq * 5.1 + ph[2]) * .1) + (r() - .5) * rough;
    for (const [px, pw, ph2, sh = .35] of peaks) { const d = Math.abs(x - px) / pw; if (d < 1) y -= ph2 * (1 - d) * (1 - d * sh); }
    pts.push([x, y]); }
  return { pts, d: `M${x0} ${B} ` + pts.map(([x, y]) => `L${fx(x)} ${fx(y)}`).join(' ') + ` L${x1} ${B} Z`, at: (x) => { const i = Math.max(0, Math.min(pts.length - 1, Math.round((x - x0) / 6))); return pts[i][1]; } };
}
/* the site's trees: a small pine for the distance, the drooping spruce up close (src/scripts/scene/util.ts) */
const pine = (x, y, h, w) => `M${fx(x)} ${fx(y - h)}L${fx(x + w * .3)} ${fx(y - h * .66)}L${fx(x + w * .13)} ${fx(y - h * .66)}L${fx(x + w * .44)} ${fx(y - h * .36)}L${fx(x + w * .2)} ${fx(y - h * .36)}L${fx(x + w * .6)} ${fx(y + 2)}L${fx(x - w * .6)} ${fx(y + 2)}L${fx(x - w * .2)} ${fx(y - h * .36)}L${fx(x - w * .44)} ${fx(y - h * .36)}L${fx(x - w * .13)} ${fx(y - h * .66)}L${fx(x - w * .3)} ${fx(y - h * .66)}Z`;
function spruce(x, by, h, w, r) {
  const N = Math.round(8 + h / 46), top = by - h, trunk = h * .075, crown = by - trunk, step = (crown - top - h * .045) / N, R = [[x, top]], L = [];
  for (let i = 0; i < N; i++) { const t = (i + 1) / N, env = w / 2 * (.1 + .9 * t ** .82), yi = top + h * .045 + (i + 1) * step;
    for (const [s, A] of [[1, R], [-1, L]]) { const reach = env * (.8 + r() * .32) * (r() < .12 ? .78 : 1), dr = step * (.18 + r() * .22);
      A.push([x + s * reach * .86, yi - step * .12 + dr * .5], [x + s * reach, yi + dr], [x + s * reach * (.38 + r() * .14), yi - step * (.08 + r() * .1)]); } }
  const tw = Math.max(2.2, w * .04); R.push([x + tw, crown], [x + tw * 1.2, by + 4]); L.push([x - tw, crown], [x - tw * 1.2, by + 4]);
  return 'M' + R.concat(L.reverse()).map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + 'Z'; }
function treesOn(at, seed, from, to, every, hmin, hmax, fill, { skip = () => false, kind = 'pine', w = .42 } = {}) { const r = rng(seed); let d = ''; for (let x = from; x < to; x += every * (.6 + r() * .8)) { if (skip(x)) continue; const h = hmin + r() * (hmax - hmin); d += kind === 'pine' ? pine(x, at(x) + 3, h, h * w) : spruce(x, at(x) + 4, h, h * w, r); } return `<path d="${d}" fill="${fill}"/>`; }
/* a cumulus: a bank of discs over a flat base, the underside shaded softly, drifting a little */
function cloud(cx, cy, s, seed, k = 1, dur = 90) { const r = rng(seed); let top = ''; const n = 9 + Math.floor(r() * 5);
  for (let i = 0; i < n; i++) { const u = i / (n - 1), dx = (u - .5) * 2.4 * s * k, env = 1 - Math.pow(Math.abs(u - .5) * 2, 1.6) * .75, rr = s * (.3 + r() * .42) * env, dy = -rr * (.5 + r() * .5) * env; top += `<circle cx="${fx(cx + dx)}" cy="${fx(cy + dy)}" r="${fx(rr)}"/>`; }
  for (let i = 0; i < 4; i++) { const dx = (r() - .5) * 1.6 * s * k, rr = s * (.5 + r() * .3); top += `<circle cx="${fx(cx + dx)}" cy="${fx(cy - rr * .25)}" r="${fx(rr)}"/>`; }
  const base = `<rect x="${fx(cx - 1.2 * s * k)}" y="${fx(cy - s * .22)}" width="${fx(2.4 * s * k)}" height="${fx(s * .4)}" rx="${fx(s * .2)}"/>`;
  const drift = (r() - .5) * 30;
  return `<g><animateTransform attributeName="transform" type="translate" values="0 0;${fx(drift)} 0;0 0" dur="${dur}s" repeatCount="indefinite"/><clipPath id="cc${seed}"><g>${top}${base}</g></clipPath><g fill="${P.cloud}" opacity=".96">${top}${base}</g><g clip-path="url(#cc${seed})"><rect x="${fx(cx - 3 * s * k)}" y="${fx(cy - s * .12)}" width="${fx(6 * s * k)}" height="${fx(s)}" fill="${P.cloudShade}" opacity=".55" filter="url(#soft)"/></g></g>`; }
const streaks = [[120, 470, 260], [560, 488, 180], [1180, 478, 300], [1420, 462, 140]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="5" rx="2.5" fill="${P.cloud}" opacity=".55"/>`).join('');

/* ---- the orb: sun by day, moon by night, on one low arc so the ridges catch it ---- */
const day = H >= 6.2 && H < 19.2;
const q = day ? (H - 6.2) / 13 : (((H + 24 - 19.2) % 24) / 11);
const ox = 200 + q * (W - 400), oy = 530 - 250 * Math.pow(Math.sin(Math.PI * q), .6);
const low = 1 - Math.pow(Math.sin(Math.PI * q), .6), orbR = day ? 44 + 22 * low : 54, glow = day ? .35 + .65 * low : .55;
const phase = (() => { const d = (Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5; return (d / 29.530588853) % 1; })();
const moonMask = `<mask id="mm"><rect x="${fx(ox - 70)}" y="${fx(oy - 70)}" width="140" height="140" fill="#fff"/><circle cx="${fx(ox - orbR * 2.2 * (phase < .5 ? -(1 - 2 * phase) : (2 * phase - 1)))}" cy="${fx(oy)}" r="${fx(orbR * 1.02)}" fill="#000"/></mask>`;
const night = 1 - sstep(6.4, 7.6, H) + sstep(18.2, 19.6, H);

/* ---- the land ---- */
const back = ridge({ base: 430, amp: 18, freq: .005, seed: 7, peaks: [[520, 260, 70], [1320, 300, 60], [900, 160, 30]] });
const far = ridge({ base: 455, amp: 26, freq: .006, seed: 11, rough: 1.2, peaks: [[1060, 250, 200, .2], [1010, 60, 22], [1125, 70, 34], [1180, 90, 40], [760, 200, 60], [300, 240, 50], [600, 120, 24], [1036, 22, 16], [1090, 26, 20], [1108, 14, 9], [985, 30, 12], [1150, 24, 14], [820, 60, 18], [700, 40, 10]] });
const midR = ridge({ base: 510, amp: 22, freq: .009, seed: 23, rough: .8, peaks: [[560, 180, 60], [1380, 240, 70], [60, 220, 40]] });
const lowR = ridge({ base: 560, amp: 18, freq: .012, seed: 37, peaks: [[400, 170, 48], [1250, 220, 55]] });
const nearR = ridge({ base: 650, amp: 14, freq: .016, seed: 41, peaks: [[1500, 300, 70]] });

/* the far peak: facets fanning from the summit, lit on the orb's side */
const px = 1060, py = far.at(px) - 2, litSide = ox < px ? -1 : 1;
function facets() { let s = ''; const D = [0, 40, 95, 160, 250]; for (const dir of [1, -1]) { const litf = dir === litSide; for (let i = 0; i < D.length - 1; i++) { const a = px + dir * D[i], b = px + dir * D[i + 1], ya = far.at(a) + (i ? 0 : -2), yb = far.at(b); const tone = litf ? lift(P.r1, [.42, .3, .22, .18][i]) : mix(P.r1, P.r2, [.55, .4, .28, .16][i]); s += `<path d="M${fx(px)} ${fx(py)} L${fx(a)} ${fx(ya)} L${fx(b)} ${fx(yb)} L${fx(b)} ${fx(yb + 90)} L${fx(a)} ${fx(ya + 90)} Z" fill="${tone}"/>`; } } const cap = `<path d="M${fx(px - 30)} ${fx(far.at(px - 30) + 2)} L${fx(px - 12)} ${fx(far.at(px - 12))} L${fx(px)} ${fx(py)} L${fx(px + 14)} ${fx(far.at(px + 14))} L${fx(px + 34)} ${fx(far.at(px + 34) + 2)} L${fx(px + 22)} ${fx(far.at(px + 22) + 26)} L${fx(px + 4)} ${fx(py + 18)} L${fx(px - 10)} ${fx(py + 32)} L${fx(px - 24)} ${fx(far.at(px - 24) + 20)} Z" fill="${lift(P.r1, .6)}"/>`; return `<g clip-path="url(#farClip)">${s}${cap}</g>`; }
/* the lookout: four legs with cross braces, a deck, the cab with its lit windows, a roof; a wire runs down to a pole */
const lookout = `<g transform="translate(${fx(px)} ${fx(py)}) scale(1.35)" fill="${P.r5}" stroke="${P.r5}">
  <path d="M-10 0 L-6.5 -32 L6.5 -32 L10 0 Z" fill="none" stroke-width="1.6"/><path d="M-9 -6 L8 -18 M9 -6 L-8 -18 M-8 -18 L7 -28 M8 -18 L-7 -28 M-8.4 -12 L8.4 -12 M-7.2 -23 L7.2 -23" stroke-width=".9" fill="none"/>
  <rect x="-13" y="-35" width="26" height="3" stroke="none"/><path d="M-13 -35 L-13 -41 M-7 -35 L-7 -40 M7 -35 L7 -40 M13 -35 L13 -41 M-13 -39 L13 -39" stroke-width="1" fill="none"/>
  <rect x="-9.5" y="-52" width="19" height="17" stroke="none"/><rect x="-7.5" y="-49" width="15" height="7.5" fill="${LAMP}" stroke="none"/><rect x="-1" y="-49" width="1.6" height="7.5" stroke="none"/><rect x="-7.5" y="-45.2" width="15" height="1" stroke="none"/>
  <path d="M-14 -52 L14 -52 L0 -59 Z" stroke="none"/><path d="M0 -59 V-67" stroke-width="1.2"/><path d="M0 -67 L5 -65 L0 -63 Z" fill="${P.r5}" stroke="none"/></g>
  <path d="M${fx(px + 16)} ${fx(py - 46)} Q ${fx(px + 80)} ${fx(py + 30)} ${fx(px + 130)} ${fx(far.at(px + 130) - 16)}" fill="none" stroke="${P.r5}" stroke-width="1.1"/><path d="M${fx(px + 130)} ${fx(far.at(px + 130) - 16)} V${fx(far.at(px + 130) + 2)}" stroke="${P.r5}" stroke-width="2"/>`;
const lampGlow = `<circle cx="${fx(px)}" cy="${fx(py - 60)}" r="54" fill="url(#lg)" opacity="${fx(.25 + .75 * night)}"><animate attributeName="opacity" values="${fx(.25 + .75 * night)};${fx(.2 + .6 * night)};${fx(.25 + .75 * night)}" dur="5s" repeatCount="indefinite"/></circle>`;
/* the river: a broad bend through the gap toward the viewer, lighter banks and a bright thread down its middle */
const river = `M790 ${fx(lowR.at(790) + 4)} C 760 600, 905 615, 850 648 S 745 688, 790 ${B} L 935 ${B} C 905 680, 975 650, 920 628 S 850 585, 900 ${fx(lowR.at(900) + 4)} Z`;
const riverBank = `M770 ${fx(lowR.at(770) + 2)} C 735 605, 915 620, 850 655 S 725 690, 770 ${B} L 955 ${B} C 920 680, 995 652, 930 626 S 835 580, 920 ${fx(lowR.at(920) + 2)} Z`;
const riverThread = `M845 ${fx(lowR.at(845) + 6)} C 820 600, 930 620, 880 650 S 790 690, 840 ${B}`;
/* the bluff: the site's near cliff and the ledge behind it (src/scripts/scene/ridges/bluff.ts), scaled into the banner.
   Big masses in near-silhouette with a broken outline, a few large low-contrast planes, a thin line of light along the
   top edges. Shapes are [x, height above the base]. */
const K = 1.55, X = (x) => (x + 30) * K - 40, Y = (h) => 672 - h * K;
const Cm = (a, pa, b) => mix(a, b, 1 - pa / 100);   /* the site's color-mix(a pa%, b) */
const r2l = lift(P.r2, .3), r2s = mix(P.r2, P.ground, .4);
const rockP = (pts) => 'M' + pts.map(([x, h]) => `${fx(X(x))} ${fx(Y(h))}`).join('L') + 'Z';
const rimP = (pts) => 'M' + pts.map(([x, h]) => `${fx(X(x))} ${fx(Y(h))}`).join('L');
const edgeBand = (pts, t) => [...pts, ...pts.slice().reverse().map(([x, h]) => [x + 1.5, h - t])];
function rockMass(m) { let o = `<path d="${rockP(m.out)}" fill="${m.base}"/>`; for (const [pts, fill] of m.planes) o += `<path d="${rockP(pts)}" fill="${fill}"/>`;
  for (const pts of m.rims) o += `<path d="${rimP(pts)}" fill="none" stroke="${m.rim}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
  for (const pts of (m.cracks || [])) o += `<path d="${rimP(pts)}" fill="none" stroke="${m.crack}" stroke-width="1.6" stroke-linecap="round"/>`; return o; }
const CLIFF = { base: Cm(P.ground, 84, P.r4), rim: Cm(P.ground, 30, r2l), crack: Cm(P.ground, 92, r2s),
  out: [[-30, -60], [-30, 166], [-8, 174], [18, 170], [36, 182], [76, 188], [100, 184], [128, 196], [168, 203], [204, 211], [236, 221], [262, 228], [288, 226], [306, 218],
        [302, 207], [288, 199], [277, 186], [281, 168], [272, 141], [262, 118], [271, 95], [262, 70], [277, 45], [300, 18], [334, -60]],
  planes: [
    [[[36, 182], [76, 188], [100, 184], [128, 196], [168, 203], [204, 211], [236, 221], [236, 182], [190, 160], [130, 152], [70, 160], [40, 168]], Cm(P.ground, 72, P.r4)],
    [edgeBand([[-8, 174], [18, 170], [36, 182], [76, 188], [100, 184], [128, 196], [168, 203], [204, 211], [236, 221], [262, 228], [288, 226], [306, 218]], 9), Cm(P.ground, 54, P.r3)],
    [[[262, 219], [288, 217], [300, 210], [288, 199], [277, 186], [281, 168], [272, 141], [262, 118], [271, 95], [262, 70], [244, 76], [240, 124], [250, 170], [256, 204]], Cm(P.ground, 80, r2l)],
    [[[262, 219], [270, 218], [262, 180], [266, 140], [258, 116], [252, 150], [256, 196]], Cm(P.ground, 74, r2l)],
    [[[306, 218], [302, 207], [288, 199], [277, 186], [282, 196], [296, 210]], Cm(P.ground, 94, r2s)],
    [[[-30, 166], [-8, 174], [18, 170], [36, 182], [40, 168], [24, 120], [-30, 110]], Cm(P.ground, 80, P.r4)],
    [[[70, 160], [130, 152], [190, 160], [210, 120], [150, 96], [80, 110]], Cm(P.ground, 90, r2s)]],
  rims: [[[-30, 166], [-8, 174], [18, 170], [36, 182], [76, 188], [100, 184], [128, 196], [168, 203], [204, 211], [236, 221], [262, 228], [288, 226], [306, 218]]],
  cracks: [[[150, 150], [158, 128], [150, 104]], [[248, 160], [240, 132]], [[60, 150], [66, 124]]] };
const LEDGE = { base: Cm(P.ground, 66, P.r4), rim: Cm(P.ground, 30, r2l),
  out: [[236, -60], [240, 90], [270, 104], [312, 117], [350, 115], [386, 104], [414, 86], [440, 60], [462, 30], [486, -60]],
  planes: [[edgeBand([[240, 90], [270, 104], [312, 117], [350, 115], [386, 104], [414, 86], [440, 60]], 8), Cm(P.ground, 48, P.r3)],
           [[[386, 96], [414, 78], [440, 54], [462, 30], [452, -20], [420, 10], [396, 50]], Cm(P.ground, 62, P.r4)]],
  rims: [[[270, 104], [312, 117], [350, 115], [386, 104], [414, 86]]] };
/* on top: pines and grass at the back, a burnt snag, and a rope fence along the viewpoint's edge */
const top = (x) => { const o = CLIFF.out; for (let i = 1; i < 14; i++) { const [xa, ha] = o[i], [xb, hb] = o[i + 1]; if (x >= xa && x <= xb) return Y(ha + (hb - ha) * (x - xa) / (xb - xa)); } return Y(170); };
let topD = ''; for (const [x, ph] of [[-12, 48], [8, 34], [56, 26], [118, 40], [140, 28], [-26, 30], [30, 22], [160, 20]]) topD += pine(X(x), top(x) + 3, ph * K, ph * K * .38);
for (const x of [30, 84, 96, 170, 182, 60, 110, 150]) { const y = top(x) + 1, xx = X(x); topD += `M${fx(xx - 6)} ${fx(y)}L${fx(xx - 3)} ${fx(y - 9)}L${fx(xx)} ${fx(y - 3)}L${fx(xx + 1.5)} ${fx(y - 12)}L${fx(xx + 4.5)} ${fx(y - 3)}L${fx(xx + 7.5)} ${fx(y - 8)}L${fx(xx + 9)} ${fx(y)}Z`; }
const topFeatures = (() => { const sx = X(92), sy = top(92) + 2, sh = 52 * K; let o = `<path d="${topD}" fill="${P.ground}"/>`;
  o += `<path d="M${fx(sx)} ${fx(sy)}V${fx(sy - sh)}M${fx(sx)} ${fx(sy - sh * .67)}l-14 -11M${fx(sx)} ${fx(sy - sh * .46)}l12 -9M${fx(sx)} ${fx(sy - sh * .85)}l9 -8" fill="none" stroke="${P.ground}" stroke-width="3.4" stroke-linecap="round"/>`;
  const posts = [196, 228, 258, 284].map((x) => [X(x), top(x)]); let fd = '', rd = '';
  for (const [x, y] of posts) fd += `M${fx(x)} ${fx(y + 1)}V${fx(y - 23)}`;
  for (let i = 0; i < posts.length - 1; i++) { const [xa, ya] = posts[i], [xb, yb] = posts[i + 1]; for (const off of [20, 11]) rd += `M${fx(xa)} ${fx(ya - off)}Q${fx((xa + xb) / 2)} ${fx((ya + yb) / 2 - off + 7)} ${fx(xb)} ${fx(yb - off)}`; }
  o += `<path d="${fd}" fill="none" stroke="${P.ground}" stroke-width="3" stroke-linecap="round"/><path d="${rd}" fill="none" stroke="${P.ground}" stroke-width="1.4" opacity=".9"/>`; return o; })();
const outcrop = `M${W + 40} ${B} L${W + 40} 430 L1480 445 L1400 470 L1330 500 L1290 540 L1270 600 L1250 ${B} Z`;
const wire = `<path d="M1300 505 Q 1360 560 1420 520 T 1540 500" fill="none" stroke="${P.ground}" stroke-width="1.4"/><path d="M1300 505 L1300 470 M1420 520 L1420 486 M1540 500 L1540 462" stroke="${P.ground}" stroke-width="2.4"/>`;
/* stars in three twinkling groups, up with the dark; birds by day */
const sr = rng(2026); const starG = ['', '', '']; for (let i = 0; i < 190; i++) { const x = sr() * W, y = Math.pow(sr(), 1.5) * 360, r = .5 + sr() * 1.1; starG[i % 3] += `<circle cx="${fx(x)}" cy="${fx(y)}" r="${fx(r)}" opacity="${fx(.25 + sr() * .6)}"/>`; }
const stars = starG.map((g, i) => `<g>${g}<animate attributeName="opacity" values="1;.55;1" dur="${4 + i * 1.7}s" begin="${i * 1.1}s" repeatCount="indefinite"/></g>`).join('');
const birds = day ? [[1300, 150, 7], [1326, 162, 6], [1348, 148, 5], [420, 190, 6]].map(([x, y, s]) => `<path d="M${x - s} ${y} q ${s * .5} -${s * .6} ${s} 0 q ${s * .5} -${s * .6} ${s} 0" fill="none" stroke="${P.ground}" stroke-opacity="${fx(.6 * (1 - night))}" stroke-width="1.3"/>`).join('') : '';
const bushes = (() => { const r = rng(77); let d = ''; for (let x = -20; x < W + 20; x += 18 + r() * 30) { const rr = 8 + r() * 14, y = 676 + r() * 10; d += `M${fx(x - rr)} ${B} A${fx(rr)} ${fx(rr * .8)} 0 0 1 ${fx(x + rr)} ${B} Z`; } return d; })();

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${HT}" viewBox="0 0 ${W} ${HT}" role="img" aria-label="A valley at ${Math.floor(H)}:${String(Math.round((H % 1) * 60)).padStart(2, '0')} in Toronto: a fire lookout on a far peak, ridges, a river and the ${day ? 'sun' : 'moon'} low in the sky">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.zenith}"/><stop offset=".55" stop-color="${P.mid}"/><stop offset="1" stop-color="${P.horizon}"/></linearGradient>
  <radialGradient id="og"><stop offset="0" stop-color="${P.orb}" stop-opacity="${fx(.55 * glow)}"/><stop offset=".35" stop-color="${P.orb}" stop-opacity="${fx(.18 * glow)}"/><stop offset="1" stop-color="${P.orb}" stop-opacity="0"/></radialGradient>
  <radialGradient id="hg" cx="${fx(ox / W)}" cy="1" r=".7"><stop offset="0" stop-color="${P.horizon}" stop-opacity="${fx(.5 * glow)}"/><stop offset="1" stop-color="${P.horizon}" stop-opacity="0"/></radialGradient>
  <radialGradient id="lg"><stop offset="0" stop-color="${LAMP}" stop-opacity=".5"/><stop offset="1" stop-color="${LAMP}" stop-opacity="0"/></radialGradient>
  <linearGradient id="fog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.horizon}" stop-opacity="0"/><stop offset="1" stop-color="${P.horizon}" stop-opacity="1"/></linearGradient>
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(P.lake, P.horizon, .55)}"/><stop offset="1" stop-color="${P.lake}"/></linearGradient>
  <linearGradient id="thread" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.orb}" stop-opacity=".9"/><stop offset="1" stop-color="${P.orb}" stop-opacity=".15"/></linearGradient>
  <filter id="soft" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
  <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="5" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .14 0"/></filter>
  <clipPath id="farClip"><path d="${far.d}"/></clipPath>
  ${day ? '' : moonMask}
</defs>
<rect width="${W}" height="${HT}" fill="url(#sky)"/>
<rect width="${W}" height="${HT}" fill="url(#hg)"/>
<g fill="#eef4ff" opacity="${fx(P.stars)}">${stars}</g>
<circle cx="${fx(ox)}" cy="${fx(oy)}" r="${orbR * 4.2}" fill="url(#og)"/>
<circle cx="${fx(ox)}" cy="${fx(oy)}" r="${orbR}" fill="${P.orb}" ${day ? '' : 'mask="url(#mm)"'}/>
${birds}
<path d="${back.d}" fill="${lift(P.r1, .5)}"/>${streaks}
${cloud(230, 420, 95, 3, 1.3, 110)}${cloud(1500, 452, 96, 5, 1.25, 130)}${cloud(700, 455, 66, 7, 1.5, 95)}${cloud(1010, 462, 52, 9, 1.1, 120)}
<path d="${far.d}" fill="${lift(P.r1, .18)}"/>${facets()}${lampGlow}${lookout}
<rect x="0" y="390" width="${W}" height="130" fill="url(#fog)" opacity="${fx(P.fog * .9)}"/>
<path d="${midR.d}" fill="${lift(P.r2, .08)}"/>
${treesOn(midR.at, 51, 0, W, 22, 9, 16, mix(P.r2, P.r3, .6), { skip: (x) => x > 760 && x < 950 })}
<rect x="0" y="470" width="${W}" height="110" fill="url(#fog)" opacity="${fx(P.fog * .7)}"/>
<path d="${lowR.d}" fill="${P.r3}"/>
<path d="${riverBank}" fill="${mix(P.r3, P.lake, .35)}"/><path d="${river}" fill="url(#water)" opacity=".92"/><path d="${riverThread}" fill="none" stroke="url(#thread)" stroke-width="5" stroke-linecap="round"/>
${treesOn(lowR.at, 53, 0, W, 18, 14, 28, mix(P.r3, P.r4, .6), { skip: (x) => x > 755 && x < 960 })}
<rect x="0" y="540" width="${W}" height="110" fill="url(#fog)" opacity="${fx(P.fog * .5)}"/>
<path d="${nearR.d}" fill="${P.r4}"/>
${treesOn(nearR.at, 57, 380, 1300, 26, 26, 50, mix(P.r4, P.r5, .7), { skip: (x) => x > 740 && x < 980, kind: 'spruce', w: .5 })}
${rockMass(LEDGE)}${rockMass(CLIFF)}${topFeatures}
<path d="${outcrop}" fill="${P.r5}"/><path d="M${W + 40} 430 L1480 445 L1400 470 L1330 500 L1290 540 L1310 548 L1350 516 L1416 490 L1490 466 L${W + 40} 452 Z" fill="${mix(P.r5, P.r4, .45)}"/><path d="M1300 575 L1340 545 L1420 520 L1500 500 L${W + 40} 490 M1285 615 L1330 585 L1410 560 L1500 540 L${W + 40} 530" fill="none" stroke="${P.ground}" stroke-opacity=".35" stroke-width="1.2"/>${wire}
${treesOn((x) => 432 + (W - x) * .03, 63, 1470, W + 20, 36, 44, 90, P.ground, { kind: 'spruce', w: .5 })}
<path d="M-40 ${B} L-40 668 Q 400 650 800 672 T ${W + 40} 660 L${W + 40} ${B} Z" fill="${P.ground}"/>${treesOn((x) => 672 + Math.sin(x * .01) * 4, 83, -20, W + 20, 24, 22, 44, P.ground, { kind: 'spruce', w: .55, skip: (x) => x > 740 && x < 980 })}<path d="${bushes}" fill="${mix(P.ground, P.r5, .5)}"/>
<rect width="${W}" height="${HT}" filter="url(#grain)" style="mix-blend-mode:overlay" opacity=".5"/>
</svg>`;
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, svg);
console.log(`scene at t=${H} → ${out} (${(svg.length / 1024).toFixed(0)} KB)`);
