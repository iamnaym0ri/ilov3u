// Makes the iPhone app's generated assets, all original, with macOS's own tools only (sips renders
// SVG to PNG, afconvert writes Core Audio files, python3 runs the two synth scripts). Re-run it after
// changing any drawing or sound here; the outputs are committed.
//   node scripts/make-ios-assets.mjs
//
// - the app icon's four alternates (Night, Blush, Mint, Paper): a placeholder "<3" in white and pink
//   with a touch of bright red. The app icon itself (AppIcon.appiconset) is the logo kit's, copied
//   from brand/logo (setup 2i), and the splash is scripts/make-splash.mjs's: this script leaves both
//   alone;
// - the envelope and jar pictures the Notification Service Extension attaches to letters, little
//   notes and new jar notes (ios/App/NotificationService/);
// - four short chimes (ios/App/App/Sounds): chat.caf, tap.caf, letter.caf (letters and notes) and
//   jar.caf (jar and reminders), Linear PCM, each well under the 30 s notification limit;
// - the seven signal sounds (ios/scripts/make-sounds.py) and the heartbeat haptic
//   (ios/scripts/make-ahap.py).
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, readdirSync, copyFileSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const app = path.join(root, "ios/App/App");
const assets = path.join(app, "Assets.xcassets");
const nse = path.join(root, "ios/App/NotificationService");
const sounds = path.join(app, "Sounds");
const only = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : null;
const tmp = mkdtempSync(path.join(os.tmpdir(), "ilov3u-assets-"));
const rel = (file) => path.relative(root, file);
const say = (file) => console.log("wrote", rel(file), `${Math.round(statSync(file).size / 1024)} KB`);

// The note jar widget's jar (round 2): brand/jar's own drawings as pictures, 3x of the widget's size.
//   node scripts/make-ios-assets.mjs --only jar
if (!only || only === "jar") {
  const out = path.join(root, "ios/App/Widgets/Jar");
  mkdirSync(out, { recursive: true });
  for (const much of ["some", "more", "full"])
    for (const ground of ["light", "dark"]) {
      const file = path.join(out, `jar-${much}-${ground}.png`);
      execFileSync("sips", ["-s", "format", "png", "-z", "348", "264", path.join(root, `brand/jar/jar-${much}-${ground}.svg`), "--out", file], { stdio: "ignore" });
      say(file);
    }
}
if (only === "jar") {
  rmSync(tmp, { recursive: true, force: true });
  process.exit(0);
}

// ---------------------------------------------------------------- pictures (SVG → PNG with sips)
function png(svg, file, size, { opaque = false } = {}) {
  mkdirSync(path.dirname(file), { recursive: true });
  const src = path.join(tmp, `${path.basename(file, ".png")}.svg`);
  writeFileSync(src, svg);
  const sips = (...args) => execFileSync("sips", args, { stdio: "ignore" });
  if (opaque) {
    // App icons may not have an alpha channel: through a best-quality JPEG, which has none.
    const flat = path.join(tmp, `${path.basename(file, ".png")}.jpg`);
    sips("-s", "format", "jpeg", "-s", "formatOptions", "best", "-z", String(size), String(size), src, "--out", flat);
    sips("-s", "format", "png", flat, "--out", file);
  } else sips("-s", "format", "png", "-z", String(size), String(size), src, "--out", file);
  say(file);
}

// The "<3": a chevron and a 3 drawn as round-capped strokes (no font involved), in a 1024 box.
const RED = "#ff1f4b";
const LESS = "M452 352L262 512L452 672";
const THREE = "M574 372C620 322 748 318 770 400C790 470 724 508 668 512C730 512 806 548 784 630C760 716 624 712 572 650";
function heartMark({ ink = "#ffffff", shadow = RED, width = 92 }) {
  const stroke = (d, colour, dx = 0, dy = 0) =>
    `<path d="${d}" transform="translate(${dx} ${dy})" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  // A touch of bright red: a soft offset shadow under the white strokes.
  return stroke(LESS, shadow, 10, 14) + stroke(THREE, shadow, 10, 14) + stroke(LESS, ink) + stroke(THREE, ink);
}
function icon({ top, bottom, ink = "#ffffff", shadow = RED }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>
  <rect width="1024" height="1024" fill="url(#bg)"/>
  ${heartMark({ ink, shadow })}
</svg>`;
}
const ICONS = {
  Night: { top: "#3a2350", bottom: "#1f1430", ink: "#ffd6e4", shadow: RED },
  Blush: { top: "#fff0f5", bottom: "#ffc4d8", ink: "#ffffff", shadow: "#ff4f7a" },
  Mint: { top: "#e6f6ee", bottom: "#a9dcc4", ink: "#ffffff", shadow: RED },
  Paper: { top: "#fbf6ee", bottom: "#efe2cf", ink: "#ff8fb8", shadow: RED },
};
const contents = (json) => JSON.stringify(json, null, 2) + "\n";
for (const [name, look] of only ? [] : Object.entries(ICONS)) {
  const dir = path.join(assets, `${name}.appiconset`);
  rmSync(dir, { recursive: true, force: true });
  png(icon(look), path.join(dir, `${name}-1024.png`), 1024, { opaque: true });
  writeFileSync(path.join(dir, "Contents.json"), contents({ images: [{ filename: `${name}-1024.png`, idiom: "universal", platform: "ios", size: "1024x1024" }], info: { author: "xcode", version: 1 } }));
}
// The notification pictures (the source app's drawings; since setup 2j in the v3 palette's plum-rose
// family: `node scripts/make-ios-assets.mjs --only notification-pictures` redraws just these two).
const BLUSH = "#f7e3ed";
const PLUM = "#612848";
const HEART = "#e2445c";
const heart = (x, y, s, fill = HEART) =>
  `<path transform="translate(${x} ${y}) scale(${s})" fill="${fill}" d="M0 30C-28 10-46-6-46-24-46-38-35-48-22-48-12-48-4-42 0-34 4-42 12-48 22-48 35-48 46-38 46-24 46-6 28 10 0 30Z"/>`;

const envelope = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <radialGradient id="glow" cx="0.5" cy="0.42" r="0.6"><stop offset="0" stop-color="#fff6fb"/><stop offset="1" stop-color="${BLUSH}"/></radialGradient>
    <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaf3"/><stop offset="1" stop-color="#f6ead9"/></linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#glow)"/>
  <g transform="translate(256 268) rotate(-6)">
    <rect x="-170" y="-110" width="340" height="230" rx="22" fill="url(#paper)" stroke="${PLUM}" stroke-width="8"/>
    <path d="M-166-104 0 22 166-104" fill="none" stroke="${PLUM}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M-166 114-48-8M166 114 48-8" fill="none" stroke="${PLUM}" stroke-width="6" stroke-linecap="round" opacity="0.55"/>
    <circle cx="0" cy="18" r="40" fill="#c9304a"/>
    ${heart(0, 22, 0.6, "#ffe9ee")}
  </g>
  <path d="M398 92Q402 112 422 116 402 120 398 140 394 120 374 116 394 112 398 92Z" fill="#d081aa"/>
  <path d="M112 380Q115 394 129 397 115 400 112 414 109 400 95 397 109 394 112 380Z" fill="#d99ab8"/>
</svg>`;

const jar = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <radialGradient id="glow" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stop-color="#fff6fb"/><stop offset="1" stop-color="${BLUSH}"/></radialGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity="0.75"/><stop offset="0.5" stop-color="#fbeaf3" stop-opacity="0.45"/><stop offset="1" stop-color="#f2d2e3" stop-opacity="0.8"/></linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#glow)"/>
  <rect x="176" y="92" width="160" height="44" rx="12" fill="#d081aa" stroke="${PLUM}" stroke-width="7"/>
  <path d="M188 136h136v20q52 26 52 96v130q0 46-46 46H182q-46 0-46-46V252q0-70 52-96Z" fill="url(#glass)" stroke="${PLUM}" stroke-width="8" stroke-linejoin="round"/>
  <g stroke="${PLUM}" stroke-width="4" stroke-linejoin="round">
    <rect x="170" y="330" width="70" height="48" rx="6" fill="#fff4c9" transform="rotate(-14 205 354)"/>
    <rect x="236" y="338" width="74" height="46" rx="6" fill="#ffd9e6" transform="rotate(9 273 361)"/>
    <rect x="290" y="300" width="62" height="44" rx="6" fill="#dff3ff" transform="rotate(-7 321 322)"/>
    <rect x="196" y="282" width="66" height="44" rx="6" fill="#e9ffe4" transform="rotate(12 229 304)"/>
  </g>
  <path d="M168 200q-8 60 0 150" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round" opacity="0.8"/>
  <circle cx="352" cy="120" r="58" fill="${HEART}" stroke="#ffffff" stroke-width="8"/>
  ${heart(352, 126, 0.78, "#ffffff")}
</svg>`;

png(envelope, path.join(nse, "envelope.png"), 512);
png(jar, path.join(nse, "jar.png"), 512);
if (only === "notification-pictures") {
  rmSync(tmp, { recursive: true, force: true });
  process.exit(0);
}

// ---------------------------------------------------------------- sounds
const RATE = 44100;
/** A struck bell: a few decaying partials; `t0` delays the note; envelope = attack × exp decay. */
const bell = (freq, t0, decay, gain, partials = [[1, 1], [2, 0.35], [2.76, 0.18], [5.4, 0.06]]) => (t) =>
  t < t0 ? 0 : partials.reduce((sum, [ratio, weight]) => sum + gain * weight * Math.sin(2 * Math.PI * freq * ratio * (t - t0)) * Math.exp(-decay * (ratio === 1 ? 1 : ratio * 0.8) * (t - t0)) * Math.min(1, (t - t0) * 400), 0);
const mix = (...voices) => (t) => voices.reduce((sum, voice) => sum + voice(t), 0);
const CHIMES = {
  // A soft "pop": a quick upward blip with a round body.
  chat: { seconds: 0.35, wave: (t) => 0.42 * Math.sin(2 * Math.PI * (520 * t + 1400 * t * t)) * Math.exp(-18 * t) * Math.min(1, t * 600) + 0.12 * Math.sin(2 * Math.PI * 1040 * t) * Math.exp(-26 * t) * Math.min(1, t * 600) },
  // A tiny sparkle: three quick high notes.
  tap: { seconds: 0.6, wave: mix(bell(1568, 0, 9, 0.22), bell(2093, 0.07, 9, 0.2), bell(2637, 0.14, 8, 0.18)) },
  // A two-note bell for letters and little notes (G5 then C6).
  letter: { seconds: 1.5, wave: mix(bell(784, 0, 3.2, 0.3), bell(1046.5, 0.2, 2.8, 0.3)) },
  // A glassy twinkle for the jar: a rising arpeggio with bright, inharmonic partials.
  jar: { seconds: 1.3, wave: mix(...[[2093, 0], [2637, 0.09], [3136, 0.18], [4186, 0.27]].map(([f, t0]) => bell(f, t0, 4.5, 0.13, [[1, 1], [2.41, 0.3], [3.9, 0.12]]))) },
};
function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((s, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), i * 2));
  const head = Buffer.alloc(44);
  head.write("RIFF", 0); head.writeUInt32LE(36 + data.length, 4); head.write("WAVE", 8);
  head.write("fmt ", 12); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22);
  head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 2, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34);
  head.write("data", 36); head.writeUInt32LE(data.length, 40);
  return Buffer.concat([head, data]);
}
const caf = (from, to) => execFileSync("afconvert", ["-f", "caff", "-d", "LEI16@44100", "-c", "1", from, to]);
mkdirSync(sounds, { recursive: true });
for (const [name, { seconds, wave }] of Object.entries(CHIMES)) {
  const n = Math.round(seconds * RATE);
  const fade = Math.round(0.015 * RATE); // a 15 ms fade-out avoids a click at the end
  let samples = Array.from({ length: n }, (_, i) => wave(i / RATE) * (i >= n - fade ? (n - i) / fade : 1));
  // Gentle and unclipped: peaks at most 0.89 (about -1 dB).
  const peak = Math.max(...samples.map(Math.abs));
  if (peak > 0.89) samples = samples.map((s) => (s * 0.89) / peak);
  const from = path.join(tmp, `${name}.wav`);
  writeFileSync(from, wav(samples));
  caf(from, path.join(sounds, `${name}.caf`));
  say(path.join(sounds, `${name}.caf`));
}
const signals = path.join(tmp, "signals");
execFileSync("python3", [path.join(root, "ios/scripts/make-sounds.py"), signals], { stdio: ["ignore", "ignore", "inherit"] });
for (const file of readdirSync(signals).filter((f) => f.endsWith(".caf")).sort()) {
  copyFileSync(path.join(signals, file), path.join(sounds, file));
  say(path.join(sounds, file));
}
const ahap = path.join(root, "ios/App/Widgets/Signals/ForTheApp/SignalsWidget-heartbeat.ahap");
execFileSync("python3", [path.join(root, "ios/scripts/make-ahap.py"), ahap], { stdio: ["ignore", "ignore", "inherit"] });
say(ahap);
rmSync(tmp, { recursive: true, force: true });
