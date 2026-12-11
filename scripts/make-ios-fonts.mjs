// The iPhone extensions' Parisienne: the upstream OFL release, unmodified, from the google/fonts
// repository at a pinned commit (ofl/parisienne/Parisienne-Regular.ttf, with its OFL.txt). Every
// copy is that file byte for byte and keeps the font's own name, so its licence, the upstream
// OFL.txt byte for byte, goes beside it.
//   node scripts/make-ios-fonts.mjs           fetch the pinned files, check their SHA-256, write the copies
//   node scripts/make-ios-fonts.mjs --check   exit 1 if a committed copy differs (offline; scripts/test-fonts.mjs)
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const UPSTREAM_COMMIT = "816c0221c70e4ceee577414378031924a2c802e9";
const base = `https://raw.githubusercontent.com/google/fonts/${UPSTREAM_COMMIT}/ofl/parisienne`;
export const UPSTREAM = {
  font: { url: `${base}/Parisienne-Regular.ttf`, sha256: "bc9ee17f022e20bc700797e5f557d14bfa43af0c98d9e6c9c5c1ca4ec7aacd57" },
  licence: { url: `${base}/OFL.txt`, sha256: "1dd84b611f4bed7f9ff9089e76a96337b187e6f283a4ab33bcb987f844f2c4db" },
};

// Where each extension keeps its copy, and the licence file beside it.
export const COPIES = [
  { font: "ios/App/NotificationContent/Letter/Fonts/Parisienne-Regular.ttf", licence: "ios/App/NotificationContent/Letter/Fonts/PARISIENNE-OFL.txt" },
  { font: "ios/App/Widgets/Signals/Fonts/SignalsWidget-Parisienne-Regular.ttf", licence: "ios/App/Widgets/Signals/Fonts/SignalsWidget-Parisienne-OFL.txt" },
  { font: "ios/App/Widgets/Notes/Fonts/NotesWidget-Parisienne-Regular.ttf", licence: "ios/App/Widgets/Notes/Fonts/NotesWidget-Parisienne-OFL.txt" },
];

export const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

async function fetchPinned({ url, sha256: want }) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const got = sha256(bytes);
  if (got !== want) throw new Error(`${url}: SHA-256 ${got}, expected ${want}`);
  return bytes;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--check")) {
    let differ = 0;
    for (const copy of COPIES) {
      for (const [file, want] of [[copy.font, UPSTREAM.font.sha256], [copy.licence, UPSTREAM.licence.sha256]]) {
        const current = await readFile(path.join(root, file)).catch(() => null);
        if (!current || sha256(current) !== want) {
          differ += 1;
          console.error(`differs: ${file}`);
        }
      }
    }
    process.exit(differ ? 1 : 0);
  }
  const font = await fetchPinned(UPSTREAM.font);
  const licence = await fetchPinned(UPSTREAM.licence);
  for (const copy of COPIES) {
    await writeFile(path.join(root, copy.font), font);
    await writeFile(path.join(root, copy.licence), licence);
  }
  console.log(`[ios-fonts] Parisienne (google/fonts ${UPSTREAM_COMMIT.slice(0, 7)}, ${font.length} bytes) → ${COPIES.length} copies`);
}
