// The Rust core's JSON vectors (core/vectors/), written by core/vectors/generate.mjs, an
// implementation of ENCRYPTION.md §3–§5 on node:crypto alone. `cargo test`, the XCTest on the
// simulator and, later, the wasm build check the same bytes; this checks the files are exactly what
// the generator writes, and that the generator agrees with itself on the points it documents.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { det, padme } from "../core/vectors/generate.mjs";
import { openReport } from "./moderation/report-seal.mjs";

const read = (name) => JSON.parse(fs.readFileSync(new URL(`../core/vectors/${name}`, import.meta.url), "utf8"));

test("every vector file is exactly what the generator writes", () => {
  const out = execFileSync(process.execPath, [new URL("../core/vectors/generate.mjs", import.meta.url).pathname, "--check"], { encoding: "utf8" });
  assert.match(out, /12 files match/);
});

test("Padmé matches the paper's worked lengths", () => {
  for (const [len, padded] of [[9, 10], [17, 18], [33, 36], [100, 104], [1000, 1024], [65537, 67584]]) assert.equal(padme(len), padded, `padme(${len})`);
});

test("det() is SHA-256 blocks of a label, as the vector files describe", () => {
  assert.equal(det("x", 40).length, 40);
  assert.deepEqual(det("x", 40).subarray(0, 32), det("x", 32));
  assert.notDeepEqual(det("x", 32), det("y", 32));
});

test("the files hold what ENCRYPTION.md promises: both phones' safety codes, a 28-character recovery code, 64 KiB chunks", () => {
  const safety = read("safety-code.json");
  for (const c of safety.cases) {
    assert.match(c.code, /^\d{60}$/);
    assert.equal(c.formatted.split(" ").length, 12);
    assert.equal(c.code, [c.account_a.fingerprint, c.account_b.fingerprint].sort().join(""));
  }
  for (const c of read("recovery-code.json").cases) assert.match(c.code, /^([0-9A-HJKMNP-TV-Z]{4}-){6}[0-9A-HJKMNP-TV-Z]{4}$/);
  assert.equal(read("media.json").chunk_len, 65536);
  const source = read("mls-interop.json");
  assert.equal(source.commit.length, 40);
  assert.equal(Object.keys(source.files).length, 5);
});

test("pairing and linking vectors: both sides' MACs, the sealed card, the channel", () => {
  const pairing = read("pairing.json");
  for (const c of pairing.cases) {
    assert.equal(c.invite_id.length, 32);
    assert.notEqual(c.inviter.mac, c.joiner.mac);
    assert.equal(c.sealed_card.length / 2, 1 + 12 + c.padded_card_len + 16);
  }
  assert.ok(pairing.mac_checks.some((m) => m.name.includes("swaps") && m.expect === "Mac"));
  const link = read("link.json");
  for (const c of link.cases) assert.equal(c.qr.length / 2, 81);
});

// core/scripts/mls-vectors.mjs, run from a copy whose pin file names a test file and server, so the
// fetch, the cache and the skip can be checked without the network.
const FETCHER = new URL("../core/scripts/mls-vectors.mjs", import.meta.url).pathname;

function fetcherCopy(url, content) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ilov3u-mls-vectors-")));
  fs.mkdirSync(path.join(root, "scripts"));
  fs.mkdirSync(path.join(root, "vectors"));
  fs.copyFileSync(FETCHER, path.join(root, "scripts", "mls-vectors.mjs"));
  const sha256 = crypto.createHash("sha256").update(content).digest("hex");
  const pin = { commit: "0".repeat(40), url, files: { "x.json": { sha256 } } };
  fs.writeFileSync(path.join(root, "vectors", "mls-interop.json"), JSON.stringify(pin));
  return { root, cache: path.join(root, "target", "mls-vectors", pin.commit) };
}

function runFetcher(root) {
  const r = spawnSync(process.execPath, [path.join(root, "scripts", "mls-vectors.mjs")], { encoding: "utf8" });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

test("the MLS vectors: offline with nothing cached, the fetcher says so and exits 3 (the interop run skips)", () => {
  const { root } = fetcherCopy("http://127.0.0.1:9/{file}", "[]");
  try {
    const r = runFetcher(root);
    assert.equal(r.code, 3);
    assert.match(r.err, /SKIPPED, offline/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("the MLS vectors: a cached file that matches its sha256 is used without the network", () => {
  const { root, cache } = fetcherCopy("http://127.0.0.1:9/{file}", "[1]");
  try {
    fs.mkdirSync(cache, { recursive: true });
    fs.writeFileSync(path.join(cache, "x.json"), "[1]");
    const r = runFetcher(root);
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out.trim(), cache);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("the MLS vectors: a fetched file that doesn't match its pinned sha256 fails and isn't cached", async () => {
  const server = http.createServer((req, res) => res.end(req.url === "/x.json" ? "[2]" : ""));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { root, cache } = fetcherCopy(`http://127.0.0.1:${server.address().port}/{file}`, "[1]");
  try {
    const r = await new Promise((resolve) => {
      const child = spawn(process.execPath, [path.join(root, "scripts", "mls-vectors.mjs")]);
      let err = "";
      child.stderr.on("data", (d) => (err += d));
      child.on("close", (code) => resolve({ code, err }));
    });
    assert.equal(r.code, 1);
    assert.match(r.err, /does not match its pinned sha256/);
    assert.equal(fs.existsSync(path.join(cache, "x.json")), false);
  } finally {
    server.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("report vectors open with the moderation tools (what the phone seals, the owner reads)", () => {
  const { cases } = read("report.json");
  assert.equal(cases.length, 2);
  for (const c of cases) {
    const opened = openReport(Buffer.from(c.moderation_secret, "hex").toString("base64url"), Buffer.from(c.sealed, "hex"));
    assert.deepEqual(opened, JSON.parse(c.report));
  }
});
