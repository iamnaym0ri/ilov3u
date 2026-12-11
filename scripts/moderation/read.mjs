// Opens a report and checks every item and file in it against what the sender sealed (an owner
// step, on the laptop that holds the moderation private key).
//
//   node read.mjs <folder from fetch.mjs --out, or a report.json> [private key file]
//
// Items: the report carries each item version's key and the content as the reporter's phone opened
// it. The key must match the sealed copy's commitment, and opening the sealed copy with it must give
// exactly that content (ENCRYPTION.md Appendix A, "Items"). An item whose sealed copy is gone
// (deleted or viewed) can't be checked and says so.
//
// Files (phase 6a): the reporter's phone sealed each reported file again under a key of its own
// (files/<id>, its key and hash inside the sealed report). It's opened into opened/ (0600). Then it
// is sealed again here under the key the sender's item gave it: when that blob's hash is the one in
// the sender's item (itself checked against its sealed copy), the file is exactly the one the sender
// sent. If the item couldn't be checked, the file is opened but marked unchecked.
import { mkdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { openReport } from "./report-seal.mjs";
import { checkItem } from "./items.mjs";
import { fileHash, openBlob, sealedHash } from "./media.mjs";

const EXTENSIONS = { "image/jpeg": "jpg", "image/png": "png", "image/gif": "gif", "image/heic": "heic", "image/webp": "webp", "video/mp4": "mp4", "video/quicktime": "mov", "audio/mp4": "m4a", "audio/mpeg": "mp3", "audio/aac": "aac" };
const safe = (text) => String(text).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64) || "x";

const [input, keyFile = path.join(homedir(), ".ilov3u-moderation", "moderation.key")] = process.argv.slice(2);
if (!input) {
  console.error("usage: read.mjs <folder | report.json> [private key file]");
  process.exit(2);
}
const folder = statSync(input).isDirectory() ? input : null;
const { report, items } = JSON.parse(readFileSync(folder ? path.join(folder, "report.json") : input, "utf8"));
const opened = openReport(readFileSync(keyFile, "utf8").trim(), Buffer.from(report.sealed, "base64"));
const byId = new Map(items.map((row) => [row.id, row]));
console.log(`Report ${report.id} (${report.reason}), ${report.created_at}`);
console.log(`Reporter ${opened.reporterId} about ${opened.reportedId}, space ${opened.spaceId}`);
if (opened.note) console.log(`Note: ${opened.note}`);
let failures = 0;
// Each checked item's sealed content (its JSON: kind, body, media), for its files.
const checked = new Map();
for (const item of opened.items ?? []) {
  const verdict = checkItem({ spaceId: report.space_id, item, sealed: byId.get(item.id) });
  if (!verdict.ok && verdict.code !== "gone") failures += 1;
  const held = byId.get(item.id)?.held ? " (from the legal hold's copy)" : "";
  console.log(`- item ${item.id} v${item.version}: ${verdict.ok ? "VERIFIED" : verdict.code}${held}`);
  if (verdict.ok) {
    console.log(`  ${verdict.text}`);
    try {
      checked.set(item.id, JSON.parse(Buffer.from(item.plaintext, "base64").toString("utf8")));
    } catch {
      // Not JSON: no files to check it against.
    }
  }
}

const files = opened.files ?? [];
if (opened.missingFiles) console.log(`The reporter's phone couldn't get ${opened.missingFiles} of the items' file(s) (gone, or past the report's 20).`);
if (files.length && !folder) {
  console.log(`This report has ${files.length} file(s): fetch it with fetch.mjs --out <folder> to open them.`);
  failures += 1;
}
if (files.length && folder) mkdirSync(path.join(folder, "opened"), { recursive: true, mode: 0o700 });
for (const file of folder ? files : []) {
  const label = `file of item ${file.item}, part ${file.part ?? 0}, ${file.role ?? "full"} (${file.mime ?? "unknown type"})`;
  const blob = path.join(folder, "files", safe(file.object));
  const out = path.join(folder, "opened", `${safe(file.item)}-${Number(file.part) || 0}-${safe(file.role ?? "full")}.${EXTENSIONS[file.mime] ?? "bin"}`);
  try {
    if (!fileHash(blob).equals(Buffer.from(file.hash, "base64"))) throw Object.assign(new Error("hash"), { code: "hash" });
    const size = openBlob(Buffer.from(file.key, "base64"), blob, out);
    if (size !== Number(file.size)) throw Object.assign(new Error("size"), { code: "size" });
    // Against the sender's own file: the reference in the item they sealed.
    const media = checked.get(file.item)?.media;
    const original = (media?.files ?? []).find((f) => f?.object === file.original)?.ref;
    let sender = "unchecked (its item couldn't be checked)";
    if (original) {
      sender = sealedHash(Buffer.from(original.key, "base64"), out).equals(Buffer.from(original.hash, "base64")) ? "MATCHES the sender's file" : "DIFFERS from the sender's file";
      if (sender.startsWith("DIFFERS")) failures += 1;
    }
    console.log(`- ${label}: OPENED ${path.relative(folder, out)} (${size} bytes); ${sender}`);
  } catch (error) {
    failures += 1;
    console.log(`- ${label}: ${error.code === "ENOENT" ? "missing (not fetched)" : `didn't open (${error.code ?? "error"})`}`);
  }
}
process.exitCode = failures ? 1 : 0;
