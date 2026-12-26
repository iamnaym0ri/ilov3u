// WCAG 2.x contrast check for palette.json: base tokens, v4 materials (object colours), chat looks and v5 feelings (no npm installs).
// Usage: node contrast.mjs [path/to/palette.json] [--feeling #rrggbb ...]
// Exit 1 if body text < 4.5:1 or meaningful UI (icons, borders, large text) < 3:1,
// in either mode, at base values or with the mood tint applied at the set percent
// (the three samples, every feeling's glow, and any --feeling given).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const args = process.argv.slice(2);
const feelings = {};
let file = join(dirname(fileURLToPath(import.meta.url)), 'palette.json');
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--feeling') feelings['custom' + (Object.keys(feelings).length + 1)] = args[++i];
  else file = args[i];
}
const P = JSON.parse(readFileSync(file, 'utf8'));
const MODES = ['light', 'dark'];
const MIN = { text: 4.5, ui: 3 };

// v4 materials and chat looks: merged into each mode; every pair is generated from the names.
// Materials are real objects and never take the mood tint, so they are fixed while the chrome around them is tinted.
if (P.materials) {
  for (const m of MODES) Object.assign(P[m], P.materials[m]);
  for (const n of P.materials.names) {
    P.checks.text.push([`mat-${n}-ink`, `mat-${n}`]);
    P.checks.ui.push([`mat-${n}-line`, 'bg', 'surface', 'surface-raised']);
  }
  for (const n of P.materials.sheets) {
    P.checks.text.push(['text', `mat-${n}`]);
    P.checks.ui.push([`mat-${n}-line`, `mat-${n}`]);
  }
}
if (P.looks) {
  for (const m of MODES) Object.assign(P[m], P.looks[m]);
  for (const n of P.looks.names) P.checks.text.push([`look-${n}-ink`, `look-${n}`]);
}
// v5 feelings: the one place emotional colour lives (pairs from design/us-profile/SPEC.md, section 3).
// Feeling colours never take the mood tint; the page around a selected tile does, so its ring is checked tinted too.
// Each feeling's glow is also the --feeling value, so every glow is tested as the mood tint below.
const feelingTints = {};
if (P.feelings) {
  for (const m of MODES) Object.assign(P[m], P.feelings[m]);
  for (const n of P.feelings.names) {
    const f = `feel-${n}`;
    P.checks.text.push([`${f}-ink`, f]);                                // the tag and tile text, and the mini battery
    P.checks.ui.push([`${f}-ring`, 'surface-raised', 'surface', 'bg']); // the selected tile: a 2pt surface-raised gap, then the ring on the sheet
    P.checks.ui.push([`${f}-line`, `${f}-face`]);                       // the face's features on its disc
    feelingTints[n] = P.feelings.light[`${f}-glow`];
  }
}

// --- colour maths ---
const hexRgb = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
const toLin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGam = c => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const lum = h => { const [r, g, b] = hexRgb(h).map(toLin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

function oklch(hex) {
  const [r, g, b] = hexRgb(hex).map(toLin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
}
function linRgb(L, C, H) {
  const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
const inGamut = v => v.every(x => x >= -1e-4 && x <= 1 + 1e-4);
function oklchHex(L, C, H) {
  if (!inGamut(linRgb(L, C, H))) { // reduce chroma to fit sRGB, as browsers do
    let lo = 0, hi = C;
    for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; inGamut(linRgb(L, mid, H)) ? (lo = mid) : (hi = mid); }
    C = lo;
  }
  return '#' + linRgb(L, C, H).map(x => Math.round(Math.min(1, Math.max(0, toGam(Math.min(1, Math.max(0, x))))) * 255)
    .toString(16).padStart(2, '0')).join('');
}
// CSS color-mix(in oklab, base, feel p%).
function mix(base, feel, p) {
  if (p <= 0) return base;
  const [L1, C1, H1] = oklch(base), [L2, C2, H2] = oklch(feel), t = p / 100;
  let d = H2 - H1; if (d > 180) d -= 360; if (d < -180) d += 360;
  // In oklab (round 2): straight across, so a nearly neutral ground keeps its own hue.
  const rad = Math.PI / 180, a = C1 * Math.cos(H1 * rad) * (1 - t) + C2 * Math.cos(H2 * rad) * t, b = C1 * Math.sin(H1 * rad) * (1 - t) + C2 * Math.sin(H2 * rad) * t;
  return oklchHex(L1 + (L2 - L1) * t, Math.hypot(a, b), (Math.atan2(b, a) / rad + 360) % 360);
}

// --- checks ---
const pairs = [];
for (const kind of ['text', 'ui'])
  for (const [fg, ...bgs] of P.checks[kind]) for (const bg of bgs) pairs.push({ fg, bg, kind, min: MIN[kind] });

// tint-optional tokens may be tinted or not: each is tested untinted, at P/2 and at P.
const optional = P.mood['tint-optional'] || [];
function tinted(mode, feel, pct, optPct) {
  const t = { ...P[mode] };
  for (const k of P.mood['tint-full']) t[k] = mix(P[mode][k], feel, pct);
  for (const k of P.mood['tint-half']) t[k] = mix(P[mode][k], feel, pct / 2);
  for (const k of optional) t[k] = mix(P[mode][k], feel, optPct);
  return t;
}
const tintedKeys = new Set([...P.mood['tint-full'], ...P.mood['tint-half'], ...optional]);
const worst = (tokens, only = pairs) => only.map(p => ({ ...p, r: ratio(tokens[p.fg], tokens[p.bg]) }))
  .reduce((w, p) => (p.r / p.min < w.r / w.min ? p : w));
const moodPairs = pairs.filter(p => tintedKeys.has(p.fg) || tintedKeys.has(p.bg));
const worstMood = (m, feel, pct) => [0, pct / 2, pct].map(o => worst(tinted(m, feel, pct, o), moodPairs))
  .reduce((w, p) => (p.r / p.min < w.r / w.min ? p : w));

let failed = 0;
const fmt = r => r.toFixed(2).padStart(5);
console.log(`ilov3u theme contrast check (${file.split(/[\\/]/).pop()})`);
console.log('text = body text, needs 4.5:1 | ui = icons, large text, borders that carry meaning, needs 3:1\n');
console.log('pair'.padEnd(44) + 'kind  light   dark   min  result');
for (const p of pairs) {
  const rs = MODES.map(m => {
    for (const k of [p.fg, p.bg]) if (!P[m][k]) throw new Error(`${m}: missing token ${k}`);
    return ratio(P[m][p.fg], P[m][p.bg]);
  });
  const ok = rs.every(r => r >= p.min);
  if (!ok) failed++;
  console.log(`${p.fg} on ${p.bg}`.padEnd(44) + p.kind.padEnd(5) + rs.map(fmt).join('  ') + `  ${p.min.toFixed(1)}  ${ok ? 'pass' : 'FAIL'}`);
}
for (const m of MODES) {
  const w = worst(P[m]);
  console.log(`\nlowest in ${m}: ${w.fg} on ${w.bg} ${w.r.toFixed(2)}:1 (min ${w.min})`);
}

const samples = { ...P.mood.samples, ...feelingTints, ...feelings };
console.log(`\nmood tint: color-mix(in oklab, base, feeling P%) on ${P.mood['tint-full'].length} tokens, P/2 on ${P.mood['tint-half'].length}` +
  (optional.length ? `, ${optional.join(' and ')} tested at 0, P/2 and P` : ''));
console.log('feeling'.padEnd(22) + 'mode   P   lowest tinted pair at P'.padEnd(52) + 'max safe P');
for (const [name, feel] of Object.entries(samples)) {
  for (const m of MODES) {
    const pct = P.mood.percent[m];
    const w = worstMood(m, feel, pct);
    const ok = w.r >= w.min;
    if (!ok) failed++;
    let max = 0;
    for (let q = 1; q <= 100; q++) { const v = worstMood(m, feel, q); if (v.r >= v.min) max = q; else break; }
    console.log(`${name} ${feel}`.padEnd(21) + ' ' + m.padEnd(6) + String(pct).padStart(3) + '  ' +
      `${w.fg} on ${w.bg} ${w.r.toFixed(2)}`.padEnd(46) + `${ok ? 'pass' : 'FAIL'}  ${max}%`);
  }
}

console.log(failed ? `\n${failed} check(s) FAILED` : '\nall checks pass');
process.exit(failed ? 1 : 0);
