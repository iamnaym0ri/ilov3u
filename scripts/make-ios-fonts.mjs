// The iPhone widgets' two faces (#417: Parisienne is nobody's default in ilov3u, so the widgets
// carry no Parisienne at all):
// - Allura, where a name is written ("for <name>", "from <name>", a signature): the same file the
//   formal letter's notification card ships (ios/App/NotificationContent/FormalLetter/Fonts), byte
//   for byte, with its OFL beside it.
// - our rounded font, M PLUS Rounded 1c Bold, everywhere else a script used to be: the latin subset
//   the app's own web font comes from (@fontsource/m-plus-rounded-1c, OFL), its WOFF unpacked to the
//   TrueType font it holds (each table inflated, nothing else changed), with the package's licence.
// Nothing is downloaded: both come from files already in the repository or in node_modules.
//   node scripts/make-ios-fonts.mjs           write the copies
//   node scripts/make-ios-fonts.mjs --check   exit 1 if a committed copy differs (offline; scripts/test-fonts.mjs)
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const SOURCES = {
  allura: { font: "ios/App/NotificationContent/FormalLetter/Fonts/FormalLetter-Allura-Regular.ttf", licence: "ios/App/NotificationContent/FormalLetter/Fonts/FormalLetter-Allura-OFL.txt" },
  rounded: { woff: "node_modules/@fontsource/m-plus-rounded-1c/files/m-plus-rounded-1c-latin-700-normal.woff", licence: "node_modules/@fontsource/m-plus-rounded-1c/LICENSE" },
};

// Where each widget keeps its copies (both widgets live in one extension; the same bytes under each
// name, so whichever registers first is the same face).
export const COPIES = ["Notes", "Signals"].flatMap((widget) => [
  { face: "allura", font: `ios/App/Widgets/${widget}/Fonts/${widget}Widget-Allura-Regular.ttf`, licence: `ios/App/Widgets/${widget}/Fonts/${widget}Widget-Allura-OFL.txt` },
  { face: "rounded", font: `ios/App/Widgets/${widget}/Fonts/${widget}Widget-Rounded-Bold.ttf`, licence: `ios/App/Widgets/${widget}/Fonts/${widget}Widget-Rounded-OFL.txt` },
]);

export const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

/** The TrueType/OpenType font a WOFF (1.0) file holds: its tables inflated, in the same order. */
export function woffToSfnt(woff) {
  if (woff.toString("latin1", 0, 4) !== "wOFF") throw new Error("not a WOFF file");
  const flavor = woff.readUInt32BE(4);
  const count = woff.readUInt16BE(12);
  const tables = [];
  for (let i = 0; i < count; i++) {
    const at = 44 + i * 20;
    const tag = woff.toString("latin1", at, at + 4);
    const offset = woff.readUInt32BE(at + 4);
    const compLength = woff.readUInt32BE(at + 8);
    const origLength = woff.readUInt32BE(at + 12);
    const checksum = woff.readUInt32BE(at + 16);
    const stored = woff.subarray(offset, offset + compLength);
    const data = compLength < origLength ? inflateSync(stored) : Buffer.from(stored);
    if (data.length !== origLength) throw new Error(`${tag}: ${data.length} bytes, expected ${origLength}`);
    tables.push({ tag, checksum, data });
  }
  let power = 1;
  while (power * 2 <= count) power *= 2;
  const head = Buffer.alloc(12 + count * 16);
  head.writeUInt32BE(flavor, 0);
  head.writeUInt16BE(count, 4);
  head.writeUInt16BE(power * 16, 6);
  head.writeUInt16BE(Math.log2(power), 8);
  head.writeUInt16BE(count * 16 - power * 16, 10);
  const parts = [head];
  let offset = head.length;
  tables.forEach((table, i) => {
    const at = 12 + i * 16;
    head.write(table.tag, at, 4, "latin1");
    head.writeUInt32BE(table.checksum, at + 4);
    head.writeUInt32BE(offset, at + 8);
    head.writeUInt32BE(table.data.length, at + 12);
    const padded = Buffer.alloc((table.data.length + 3) & ~3);
    table.data.copy(padded);
    parts.push(padded);
    offset += padded.length;
  });
  return Buffer.concat(parts);
}

/** Each copy's bytes, made from the sources: [{ file, bytes }]. */
export function expected() {
  const read = (file) => readFileSync(path.join(root, file));
  const faces = {
    allura: { font: read(SOURCES.allura.font), licence: read(SOURCES.allura.licence) },
    rounded: { font: woffToSfnt(read(SOURCES.rounded.woff)), licence: read(SOURCES.rounded.licence) },
  };
  return COPIES.flatMap((copy) => [
    { file: copy.font, bytes: faces[copy.face].font },
    { file: copy.licence, bytes: faces[copy.face].licence },
  ]);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = expected();
  if (process.argv.includes("--check")) {
    let differ = 0;
    for (const { file, bytes } of files) {
      const current = await readFile(path.join(root, file)).catch(() => null);
      if (!current || sha256(current) !== sha256(bytes)) {
        differ += 1;
        console.error(`differs: ${file}`);
      }
    }
    process.exit(differ ? 1 : 0);
  }
  for (const { file, bytes } of files) await writeFile(path.join(root, file), bytes);
  console.log(`[ios-fonts] Allura + M PLUS Rounded 1c Bold → ${COPIES.length} copies`);
}
