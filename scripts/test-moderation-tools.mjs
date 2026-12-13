// The moderation tools (scripts/moderation/) run on their own: the owner copies the folder to the
// laptop. Node's built-ins only, nothing from the repository, no packages. Checked here by reading
// their imports, by running a copy from outside the repository against a small fake Postgres
// server (SCRAM-SHA-256 sign-in, the simple query protocol), and with RFC 7677's SCRAM vector.
import assert from "node:assert/strict";
import { test } from "node:test";
import { execFile } from "node:child_process";
import { createCipheriv, createHash, createHmac, pbkdf2Sync, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { builtinModules } from "node:module";
import net from "node:net";
import { cp, mkdtemp, readdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);
const FOLDER = fileURLToPath(new URL("./moderation/", import.meta.url));
const { scram } = await import("./moderation/pg.mjs");
const { moderationKeyPair, sealReport } = await import("./moderation/report-seal.mjs");
const { deriveItem, itemAdditionalData } = await import("./moderation/items.mjs");

const IMPORT = /^\s*import\s[^"']*?["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)|\brequire\(\s*["']([^"']+)["']\s*\)/gm;

test("Every moderation file imports only Node's built-ins and its own folder", async () => {
  const files = (await readdir(FOLDER)).filter((name) => name.endsWith(".mjs"));
  assert.deepEqual(files.sort(), ["act.mjs", "close.mjs", "fetch.mjs", "hold.mjs", "items.mjs", "keygen.mjs", "media.mjs", "ops.mjs", "pg.mjs", "read.mjs", "remove.mjs", "report-seal.mjs", "review-invite.mjs"]);
  const builtins = new Set(builtinModules);
  for (const name of files) {
    const text = await readFile(path.join(FOLDER, name), "utf8");
    for (const match of text.matchAll(IMPORT)) {
      const spec = match[1] ?? match[2] ?? match[3];
      if (spec.startsWith("node:")) {
        assert.ok(builtins.has(spec.slice(5)), `${name}: ${spec} isn't a Node built-in`);
        continue;
      }
      assert.match(spec, /^\.\/[a-z-]+\.mjs$/, `${name}: ${spec} reaches outside the folder (or is a package)`);
      assert.ok(files.includes(spec.slice(2)), `${name}: ${spec} isn't in the folder`);
    }
  }
});

// Setup 1: the tools compared import.meta.url with `file://` + argv[1], so close, hold and
// review-invite did nothing (exit 0) from a folder with a space in its path, through a symlink, or on
// Windows (C:\... against file:///C:/...); fetch missed symlinks. Each must answer from all of them.
test("Every tool with a command line runs from a path with a space, through a symlink, and by its plain name", async () => {
  const { isMain } = await import("./moderation/ops.mjs");
  const dir = await mkdtemp(path.join(os.tmpdir(), "ilov3u-moderation-paths-"));
  try {
    const tools = path.join(dir, "a folder with spaces", "tools");
    await cp(FOLDER, tools, { recursive: true });
    const linked = path.join(dir, "linked-tools");
    await symlink(tools, linked);
    const env = { PATH: process.env.PATH };
    const commands = [
      ["close.mjs", /usage: close\.mjs <report id>/],
      ["hold.mjs", /--reason ncmec \| law_enforcement \| other/],
      ["review-invite.mjs", /Give the invite link the app made/],
      ["fetch.mjs", /Set DATABASE_URL in this terminal first/],
    ];
    for (const [name, says] of commands) {
      for (const [how, file, cwd] of [["a path with a space", path.join(tools, name), dir], ["a symlink", path.join(linked, name), dir], ["its plain name", name, tools]]) {
        const result = await run(process.execPath, [file], { cwd, env }).then(() => ({ code: 0, stderr: "" }), (error) => error);
        assert.equal(result.code, 2, `${name} from ${how} exited ${result.code} (0: it did nothing)`);
        assert.match(result.stderr, says, `${name} from ${how}`);
      }
    }
    // Imported, a tool is not the main script; a missing argv[1] or file is never it either.
    const close = pathToFileURL(path.join(tools, "close.mjs")).href;
    assert.equal(isMain(close, path.join(linked, "close.mjs")), true);
    assert.equal(isMain(close, path.join(tools, "hold.mjs")), false);
    assert.equal(isMain(close, undefined), false);
    assert.equal(isMain(close, path.join(dir, "nothing-here.mjs")), false);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("SCRAM-SHA-256 follows RFC 7677's example exchange", () => {
  const client = scram("pencil", "rOprNGfwEbeRWgbNEkqO", "user");
  assert.equal(client.first, "n,,n=user,r=rOprNGfwEbeRWgbNEkqO");
  const final = client.final("r=rOprNGfwEbeRWgbNEkqO%hvYDpWUa2RaTCAfuxFIlj)hNlF$k0,s=W22ZaJ0SNY7soEsUEjb6gQ==,i=4096");
  assert.equal(final.message, "c=biws,r=rOprNGfwEbeRWgbNEkqO%hvYDpWUa2RaTCAfuxFIlj)hNlF$k0,p=dHzbZapWIk4jUhN+Ute9ytag9zjfMHgsqmmiz7AndVQ=");
  final.check("v=6rriTRBi23WpRR/wtup+mMhUZUn/dB5nLTJRsjl95G4=");
  assert.throws(() => final.check("v=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="), /didn't prove/);
  assert.throws(() => client.final("r=someone-else,s=W22ZaJ0SNY7soEsUEjb6gQ==,i=4096"), /understood/);
});

// ---------- a fake Postgres server: just enough of the protocol for fetch.mjs ----------

const int32 = (n) => {
  const b = Buffer.alloc(4);
  b.writeInt32BE(n);
  return b;
};
const int16 = (n) => {
  const b = Buffer.alloc(2);
  b.writeInt16BE(n);
  return b;
};
const cstr = (s) => Buffer.concat([Buffer.from(s, "utf8"), Buffer.from([0])]);
const msg = (type, ...parts) => {
  const body = Buffer.concat(parts);
  return Buffer.concat([Buffer.from(type), int32(body.length + 4), body]);
};
const auth = (code, data = Buffer.alloc(0)) => msg("R", int32(code), data);
const hmac = (key, text) => createHmac("sha256", key).update(text).digest();

/** Answers `answer(sql)` -> rows ({ column: text | null }) after a SCRAM sign-in with `password`. */
function fakePostgres({ password, answer, offerTls = false }) {
  const seen = { queries: [], user: null, signedIn: false };
  const server = net.createServer((socket) => {
    let buffer = Buffer.alloc(0);
    let started = false;
    let scramState = null;
    const salt = randomBytes(16);
    const salted = pbkdf2Sync(password, salt, 4096, 32, "sha256");
    socket.on("data", (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      for (;;) {
        if (!started) {
          if (buffer.length < 4 || buffer.length < buffer.readInt32BE(0)) return;
          const length = buffer.readInt32BE(0);
          const body = buffer.subarray(4, length);
          buffer = buffer.subarray(length);
          if (body.readInt32BE(0) === 80877103) {
            socket.write(Buffer.from(offerTls ? "S" : "N"));
            if (offerTls) socket.destroy();
            continue;
          }
          const params = body.subarray(4).toString("utf8").split("\0");
          seen.user = params[params.indexOf("user") + 1];
          started = true;
          socket.write(auth(10, Buffer.concat([cstr("SCRAM-SHA-256"), Buffer.from([0])])));
          continue;
        }
        if (buffer.length < 5 || buffer.length < 1 + buffer.readInt32BE(1)) return;
        const type = String.fromCharCode(buffer[0]);
        const body = buffer.subarray(5, 1 + buffer.readInt32BE(1));
        buffer = buffer.subarray(1 + buffer.readInt32BE(1));
        if (type === "p" && !scramState) {
          const end = body.indexOf(0);
          const first = body.subarray(end + 5).toString("utf8");
          const firstBare = first.slice(3);
          const nonce = /r=([^,]+)/.exec(firstBare)[1] + randomBytes(9).toString("base64");
          const serverFirst = `r=${nonce},s=${salt.toString("base64")},i=4096`;
          scramState = { firstBare, serverFirst, nonce };
          socket.write(auth(11, Buffer.from(serverFirst)));
        } else if (type === "p") {
          const final = body.toString("utf8");
          const withoutProof = final.replace(/,p=[^,]+$/, "");
          const proof = Buffer.from(/,p=([^,]+)$/.exec(final)[1], "base64");
          const message = `${scramState.firstBare},${scramState.serverFirst},${withoutProof}`;
          const storedKey = createHash("sha256").update(hmac(salted, "Client Key")).digest();
          const signature = hmac(storedKey, message);
          const clientKey = Buffer.from(proof.map((byte, i) => byte ^ signature[i]));
          const ok = withoutProof === `c=biws,r=${scramState.nonce}` && timingSafeEqual(createHash("sha256").update(clientKey).digest(), storedKey);
          if (!ok) {
            socket.end(msg("E", cstr("SFATAL"), cstr("C28P01"), cstr(`Mpassword authentication failed for user "${seen.user}"`), Buffer.from([0])));
            return;
          }
          seen.signedIn = true;
          socket.write(Buffer.concat([
            auth(12, Buffer.from(`v=${hmac(hmac(salted, "Server Key"), message).toString("base64")}`)),
            auth(0),
            msg("S", cstr("server_version"), cstr("17.0")),
            msg("K", int32(1), int32(2)),
            msg("Z", Buffer.from("I")),
          ]));
        } else if (type === "Q") {
          const sql = body.subarray(0, body.length - 1).toString("utf8");
          seen.queries.push(sql);
          const rows = answer(sql);
          const columns = rows.length ? Object.keys(rows[0]) : [];
          const parts = [msg("T", int16(columns.length), ...columns.map((name) => Buffer.concat([cstr(name), Buffer.alloc(18)]))) ];
          for (const row of rows)
            parts.push(msg("D", int16(columns.length), ...columns.map((name) => (row[name] === null ? int32(-1) : Buffer.concat([int32(Buffer.byteLength(row[name])), Buffer.from(row[name])])))));
          parts.push(msg("C", cstr(`SELECT ${rows.length}`)), msg("Z", Buffer.from("I")));
          socket.write(Buffer.concat(parts));
        } else if (type === "X") socket.end();
      }
    });
    socket.on("error", () => {});
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({ port: server.address().port, seen, close: () => new Promise((done) => server.close(done)) })));
}

/** One sealed item version, as the core seals it (items.mjs is the opening side). */
function sealItem({ key, spaceId, itemId, version, authorAccount, authorDevice, plaintext }) {
  const d = deriveItem(key, itemId);
  const cipher = createCipheriv("aes-256-gcm", d.encKey, d.nonce);
  cipher.setAAD(itemAdditionalData({ spaceId, itemId, version, authorAccount, authorDevice }));
  const padded = Buffer.concat([plaintext, Buffer.from([0x80]), Buffer.alloc(7)]);
  return { ciphertext: Buffer.concat([cipher.update(padded), cipher.final(), cipher.getAuthTag()]), commitment: d.commitment };
}

test("A copy of the folder outside the repository fetches a report from Postgres and reads it", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "ilov3u-moderation-"));
  try {
    const tools = path.join(dir, "tools");
    await cp(FOLDER, tools, { recursive: true });
    const keys = moderationKeyPair();
    const keyFile = path.join(dir, "moderation.key");
    await writeFile(keyFile, `${keys.privateKey}\n`, { mode: 0o600 });

    const [spaceId, reportId, itemId, reporter, reported, device] = [randomUUID(), randomUUID(), randomUUID(), randomUUID(), randomUUID(), randomUUID()];
    const key = randomBytes(32);
    const plaintext = Buffer.from("a message someone reported", "utf8");
    const sealedItem = sealItem({ key, spaceId, itemId, version: 2, authorAccount: reported, authorDevice: device, plaintext });
    const sealed = sealReport(keys.publicKey, {
      v: 1,
      reason: "harassment",
      reporterId: reporter,
      reportedId: reported,
      spaceId,
      items: [{ id: itemId, version: 2, key: key.toString("base64"), authorAccount: reported, authorDevice: device, plaintext: plaintext.toString("base64") }],
    });
    const report = { id: reportId, reporter_id: reporter, reported_id: reported, space_id: spaceId, reason: "harassment", item_ids: JSON.stringify([itemId]), sealed: sealed.toString("base64"), created_at: "2026-12-08 10:00:00+00", status: "open" };
    const item = { id: itemId, version: "2", author_user_id: reported, author_device_id: device, ciphertext: sealedItem.ciphertext.toString("base64"), commitment: sealedItem.commitment.toString("base64"), deleted_at: null, viewed_at: null };
    const db = await fakePostgres({
      password: "a-test-password",
      answer: (sql) => (/from reports where status = 'open'/.test(sql) ? [{ id: reportId, reason: "harassment", created_at: report.created_at }] : /from reports where id = /.test(sql) ? [report] : /from sealed_items/.test(sql) ? [item] : []),
    });
    try {
      const env = { PATH: process.env.PATH, HOME: dir, DATABASE_URL: `postgres://moderator:a-test-password@127.0.0.1:${db.port}/postgres` };
      const open = await run(process.execPath, ["fetch.mjs", "--open"], { cwd: tools, env });
      assert.match(open.stdout, new RegExp(`^${reportId}  2026-12-08 10:00:00\\+00  harassment$`, "m"));
      assert.equal(db.seen.user, "moderator");
      assert.ok(db.seen.signedIn);

      const fetched = await run(process.execPath, ["fetch.mjs", reportId], { cwd: tools, env });
      const json = JSON.parse(fetched.stdout);
      assert.deepEqual(json.report.item_ids, [itemId]);
      assert.equal(json.items[0].version, 2);
      assert.ok(db.seen.queries.some((sql) => sql.includes(`space_id = '${spaceId}' and id in ('${itemId}')`)));
      const reportFile = path.join(dir, "report.json");
      await writeFile(reportFile, fetched.stdout);

      const read = await run(process.execPath, ["read.mjs", reportFile, keyFile], { cwd: tools, env });
      assert.match(read.stdout, /Reporter .* about .*, space /);
      assert.match(read.stdout, new RegExp(`- item ${itemId} v2: VERIFIED`));
      assert.match(read.stdout, /a message someone reported/);

      // A wrong password is refused by the server, and said so plainly (exit 1, no stack).
      const wrong = await run(process.execPath, ["fetch.mjs", "--open"], { cwd: tools, env: { ...env, DATABASE_URL: `postgres://moderator:nope@127.0.0.1:${db.port}/postgres` } }).catch((error) => error);
      assert.equal(wrong.code, 1);
      assert.match(wrong.stderr, /password authentication failed/);
      // A report id that isn't a uuid never reaches the database.
      const bad = await run(process.execPath, ["fetch.mjs", "x' or '1'='1"], { cwd: tools, env }).catch((error) => error);
      assert.equal(bad.code, 1);
      assert.match(bad.stderr, /usage/);
    } finally {
      await db.close();
    }

    // TLS is required unless the address is local or says otherwise.
    const plain = await fakePostgres({ password: "x", answer: () => [] });
    try {
      const refused = await run(process.execPath, ["fetch.mjs", "--open"], { cwd: tools, env: { PATH: process.env.PATH, DATABASE_URL: `postgres://m:x@127.0.0.1:${plain.port}/postgres?sslmode=require` } }).catch((error) => error);
      assert.equal(refused.code, 1);
      assert.match(refused.stderr, /doesn't offer TLS/);
    } finally {
      await plain.close();
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
