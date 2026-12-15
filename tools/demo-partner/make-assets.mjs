// mochi's assets, all made here and committed (#433, #439): its picture, our own line drawing of a
// little round mochi, drawn close so it fills a small round photo and never reads as a letter; the
// flowers it frames on the reviewer's shrine (no face: mochi has no picture of them); both SVG
// rendered to PNG by macOS's sips; and the soft two-note hum it sends back for a voice note
// (synthesised here, no voice; AAC by macOS's afconvert). Re-run after a change:
//   node tools/demo-partner/make-assets.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), "assets");
mkdirSync(out, { recursive: true });
const tmp = mkdtempSync(path.join(os.tmpdir(), "mochi-assets-"));

const INK = "#5a3d63";
// Drawn close (the view box is the mochi and its leaf), on a warm pink, so it fills a small circle.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="384" height="384" viewBox="48 44 288 288">
<rect x="0" y="0" width="384" height="384" fill="#fbd3e2"/>
<circle cx="70" cy="80" r="6" fill="#e9c6e4"/><circle cx="318" cy="64" r="4" fill="#e9c6e4"/><circle cx="330" cy="300" r="5" fill="#e9c6e4"/>
<ellipse cx="192" cy="318" rx="118" ry="16" fill="#ead3e8"/>
<path d="M70 246 C70 156 124 104 192 104 C260 104 314 156 314 246 C314 296 262 314 192 314 C122 314 70 296 70 246 Z" fill="#fffafc" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>
<path d="M104 160 C122 132 150 118 178 114" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round"/>
<path d="M192 106 C186 84 196 66 216 58 C222 78 212 98 192 106 Z" fill="#bfe3c8" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
<path d="M146 222 Q158 208 170 222" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
<path d="M214 222 Q226 208 238 222" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
<ellipse cx="132" cy="250" rx="18" ry="11" fill="#f6b8cf"/><ellipse cx="252" cy="250" rx="18" ry="11" fill="#f6b8cf"/>
<path d="M180 246 Q186 256 192 246 Q198 256 204 246" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M300 132 C300 122 312 118 316 128 C320 118 332 122 332 132 C332 144 316 152 316 152 C316 152 300 144 300 132 Z" fill="#f08fb4"/>
</svg>`;
// The reviewer's shrine portrait: three daisies tied with a ribbon, and a little heart.
const daisy = (x, y, r) =>
  `<g transform="translate(${x} ${y})">${Array.from({ length: 8 }, (_, k) => `<ellipse cx="0" cy="${-r * 0.78}" rx="${r * 0.38}" ry="${r * 0.62}" transform="rotate(${k * 45})" fill="#fffafc" stroke="${INK}" stroke-width="5"/>`).join("")}<circle r="${r * 0.42}" fill="#ffd98a" stroke="${INK}" stroke-width="5"/></g>`;
const flowers = `<svg xmlns="http://www.w3.org/2000/svg" width="384" height="384" viewBox="0 0 384 384">
<rect width="384" height="384" fill="#f7e9f5"/>
<circle cx="64" cy="70" r="6" fill="#e9c6e4"/><circle cx="326" cy="300" r="5" fill="#e9c6e4"/><circle cx="58" cy="292" r="4" fill="#e9c6e4"/>
<path d="M192 330 C190 270 150 230 128 182" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
<path d="M192 330 C192 260 194 200 196 140" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
<path d="M192 330 C196 270 236 236 262 190" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
<path d="M166 262 C140 250 128 228 132 208 C154 214 168 236 166 262 Z" fill="#bfe3c8" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
<path d="M220 250 C246 242 260 222 258 202 C236 206 222 226 220 250 Z" fill="#bfe3c8" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
${daisy(128, 176, 44)}${daisy(196, 128, 48)}${daisy(264, 184, 42)}
<path d="M192 300 C170 284 150 292 156 308 C162 322 184 312 192 300 C200 312 222 322 228 308 C234 292 214 284 192 300 Z" fill="#f6b8cf" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
<path d="M298 92 C298 82 310 78 314 88 C318 78 330 82 330 92 C330 104 314 112 314 112 C314 112 298 104 298 92 Z" fill="#f08fb4"/>
</svg>`;
for (const [name, text] of [["mochi", svg], ["for-you", flowers]]) {
  const svgFile = path.join(tmp, `${name}.svg`);
  writeFileSync(svgFile, text);
  execFileSync("sips", ["-s", "format", "png", svgFile, "--out", path.join(out, `${name}.png`)], { stdio: "ignore" });
}

// The hum: two soft notes (a rising "mm-hm"), sine with a touch of its octave, gentle vibrato and
// a slow swell in and out. 22.05 kHz mono, 2.4 s.
const RATE = 22050;
const SECONDS = 2.4;
const n = Math.round(RATE * SECONDS);
const pcm = Buffer.alloc(44 + n * 2);
const notes = [
  { from: 0.1, to: 1.05, hz: 329.63 },
  { from: 1.2, to: 2.3, hz: 392.0 },
];
for (let i = 0; i < n; i++) {
  const t = i / RATE;
  let v = 0;
  for (const note of notes) {
    if (t < note.from || t > note.to) continue;
    const local = (t - note.from) / (note.to - note.from);
    const env = Math.sin(Math.PI * local) ** 1.5;
    const hz = note.hz * (1 + 0.006 * Math.sin(2 * Math.PI * 5 * t));
    v += env * (0.8 * Math.sin(2 * Math.PI * hz * t) + 0.15 * Math.sin(4 * Math.PI * hz * t));
  }
  pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v * 0.45)) * 32767), 44 + i * 2);
}
pcm.write("RIFF", 0);
pcm.writeUInt32LE(36 + n * 2, 4);
pcm.write("WAVEfmt ", 8);
pcm.writeUInt32LE(16, 16);
pcm.writeUInt16LE(1, 20);
pcm.writeUInt16LE(1, 22);
pcm.writeUInt32LE(RATE, 24);
pcm.writeUInt32LE(RATE * 2, 28);
pcm.writeUInt16LE(2, 32);
pcm.writeUInt16LE(16, 34);
pcm.write("data", 36);
pcm.writeUInt32LE(n * 2, 40);
const wav = path.join(tmp, "hum.wav");
writeFileSync(wav, pcm);
execFileSync("afconvert", ["-f", "m4af", "-d", "aac", "-b", "64000", wav, path.join(out, "hum.m4a")], { stdio: "ignore" });

for (const name of ["mochi.png", "for-you.png", "hum.m4a"]) console.log("wrote", name, `${Math.round(statSync(path.join(out, name)).size / 1024)} KB`);
rmSync(tmp, { recursive: true, force: true });
