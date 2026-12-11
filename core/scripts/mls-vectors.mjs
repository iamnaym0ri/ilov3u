#!/usr/bin/env node
// Fetches the MLS interop vectors pinned in core/vectors/mls-interop.json into a git-ignored cache,
// core/target/mls-vectors/<commit>/, checking every file's sha256. They're never committed.
//
//   node core/scripts/mls-vectors.mjs     prints the cache folder on success
//
// Exit codes: 0 ready; 1 a file doesn't match its pinned sha256 (or the server refused it);
// 3 offline (the fetch couldn't reach the server), so the caller skips.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CORE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pin = JSON.parse(fs.readFileSync(path.join(CORE, "vectors/mls-interop.json"), "utf8"));
const cache = path.join(CORE, "target/mls-vectors", pin.commit);
const sha256 = (b) => crypto.createHash("sha256").update(b).digest("hex");
const say = (m) => console.error(`mls-vectors: ${m}`);

fs.mkdirSync(cache, { recursive: true });
let fetched = 0;
for (const [file, want] of Object.entries(pin.files)) {
  const target = path.join(cache, file);
  if (fs.existsSync(target) && sha256(fs.readFileSync(target)) === want.sha256) continue;
  const url = pin.url.replace("{commit}", pin.commit).replace("{file}", file);
  let res;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  } catch (e) {
    say(`SKIPPED, offline: could not reach ${new URL(url).host} for ${file} (${e.cause?.code ?? e.name}). The MLS interop vectors are fetched at test time and none are cached for ${pin.commit.slice(0, 12)}.`);
    process.exit(3);
  }
  if (!res.ok) {
    say(`${file}: ${url} answered ${res.status}`);
    process.exit(1);
  }
  const body = Buffer.from(await res.arrayBuffer());
  if (sha256(body) !== want.sha256) {
    say(`${file} from ${url} does not match its pinned sha256; nothing cached`);
    process.exit(1);
  }
  fs.writeFileSync(`${target}.part`, body);
  fs.renameSync(`${target}.part`, target);
  fetched += 1;
}
say(`${Object.keys(pin.files).length} files match their pinned sha256 (mlswg/mls-implementations@${pin.commit.slice(0, 12)}; ${fetched} fetched, the rest cached)`);
console.log(cache);
