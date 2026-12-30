// The leak check (scripts/check-leaks.mjs) against a throwaway repository and made-up words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { run, parseWords, scanBuffer, hashPhrase, scanHashes, loadHashes } from "./check-leaks.mjs";

const WORDS = [
  "# made-up words for the test",
  "<personal-1>\tname\tzebracorn",
  "<personal-2>\tattribute(review)\tre:\\bquuxly\\b",
  "-\tip\tre:\\bfoobarchar\\b",
].join("\n");

function repo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "leaks-"));
  const words = path.join(dir, "..", `${path.basename(dir)}-words.txt`);
  fs.writeFileSync(words, WORDS);
  const git = (...args) =>
    execFileSync("git", ["-c", "user.name=tester", "-c", "user.email=t@example.invalid", "-c", "core.hooksPath=/dev/null", ...args], {
      cwd: dir,
      env: { ...process.env, GIT_AUTHOR_NAME: "tester", GIT_AUTHOR_EMAIL: "t@example.invalid", GIT_COMMITTER_NAME: "tester", GIT_COMMITTER_EMAIL: "t@example.invalid" },
    }).toString();
  git("init", "-q", "-b", "main");
  git("config", "user.name", "tester");
  git("config", "user.email", "t@example.invalid");
  const write = (name, data) => {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), data);
  };
  const commit = (msg = "change", ...extra) => {
    git("add", "-A");
    git("commit", "-q", "--allow-empty", "-m", msg, ...extra);
  };
  const check = (argv = []) => {
    const lines = [];
    const result = run({ root: dir, argv, env: { ILOV3U_LEAK_WORDS: words }, log: (l) => lines.push(l) });
    return { ...result, out: lines.join("\n") };
  };
  return { dir, words, git, write, commit, check, cleanup: () => (fs.rmSync(dir, { recursive: true, force: true }), fs.rmSync(words, { force: true })) };
}

test("parses literals, regexes, comments and ip labels", () => {
  const words = parseWords(WORDS);
  assert.deepEqual(words.map((w) => w.label), ["<personal-1>", "<personal-2>", "ip-1"]);
  assert.throws(() => parseWords("# nothing\n"), /no patterns/);
  assert.throws(() => parseWords("<p>\tname\n"), /three/);
});

test("a clean repository passes", (t) => {
  const r = repo();
  t.after(r.cleanup);
  r.write("a.txt", "nothing to see\n");
  r.commit();
  const { leaks } = r.check();
  assert.equal(leaks.length, 0);
});

test("finds a word in a tracked file with file:line and label, never the word", (t) => {
  const r = repo();
  t.after(r.cleanup);
  r.write("src/a.js", "one\ntwo ZebraCorn three\n");
  r.commit();
  const { leaks, out } = r.check();
  assert.ok(leaks.includes("src/a.js:2 <personal-1>"), out);
  assert.ok(!/zebracorn/i.test(out));
});

test("finds words in file names, binaries (UTF-16) and regex patterns", (t) => {
  const r = repo();
  t.after(r.cleanup);
  r.write("img/zebracorn.png", Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  r.write("font.bin", Buffer.concat([Buffer.from([0, 1, 2]), Buffer.from("foobarchar", "utf16le")]));
  r.write("b.md", "is quuxly here\n");
  r.commit();
  const { leaks } = r.check();
  assert.ok(leaks.some((l) => l.startsWith("img/zebracorn.png (file name)") && l.endsWith("<personal-1>")));
  assert.ok(leaks.some((l) => l.startsWith("font.bin:") && l.endsWith("ip-1")));
  assert.ok(leaks.includes("b.md:1 <personal-2>"));
});

test("history: a removed file, an author and a commit message are still found", (t) => {
  const r = repo();
  t.after(r.cleanup);
  r.write("old.txt", "zebracorn\n");
  r.commit();
  fs.rmSync(path.join(r.dir, "old.txt"));
  r.commit("remove it");
  r.commit("about quuxly");
  r.commit("by someone", "--author", "Zebracorn <z@example.invalid>");
  const { leaks } = r.check();
  assert.ok(leaks.some((l) => / old\.txt:1 <personal-1>$/.test(l)));
  assert.ok(leaks.some((l) => / message:1 <personal-2>$/.test(l)));
  assert.ok(leaks.some((l) => / author:1 <personal-1>$/.test(l)));
});

test("build output in dist/ is scanned", (t) => {
  const r = repo();
  t.after(r.cleanup);
  r.commit();
  r.write("dist/assets/app.js", "x='zebracorn'");
  assert.ok(r.check().leaks.includes("dist/assets/app.js:1 <personal-1>"));
  assert.ok(r.check(["--dist-only"]).leaks.includes("dist/assets/app.js:1 <personal-1>"));
});

test("--path scans one directory (names and bytes), e.g. a built .app", (t) => {
  const r = repo();
  t.after(r.cleanup);
  r.commit();
  r.write("out/App.app/public/main.js", "x='zebracorn'");
  r.write("out/App.app/foobarchar.png", "clean");
  const { leaks } = r.check(["--path", "out/App.app"]);
  assert.ok(leaks.includes("App.app/public/main.js:1 <personal-1>"));
  assert.ok(leaks.includes("App.app/foobarchar.png (file name):1 ip-1"));
  assert.equal(leaks.length, 2);
  assert.throws(() => r.check(["--path", "missing"]), /needs a directory/);
});

test("the Rust core: tracked files in core/ are scanned, cargo's target/ and build/ are not, the framework is", (t) => {
  const r = repo();
  t.after(r.cleanup);
  r.write(".gitignore", "core/target/\ncore/build/\nios/Core/Ilov3uCore.xcframework/\n");
  r.write("core/Cargo.toml", "[workspace]\n");
  r.write("core/crates/ilov3u-crypto/src/lib.rs", "// zebracorn\n");
  r.write("core/target/release/libilov3u_ffi.dylib", "zebracorn");
  r.write("core/build/xcframework/Ilov3uCore", "zebracorn");
  r.write("ios/Core/Ilov3uCore.xcframework/ios-arm64/Ilov3uCore.framework/Ilov3uCore", "zebracorn");
  r.commit();
  const all = r.check().leaks;
  assert.ok(all.includes("core/crates/ilov3u-crypto/src/lib.rs:1 <personal-1>"));
  assert.ok(all.includes("ios/Core/Ilov3uCore.xcframework/ios-arm64/Ilov3uCore.framework/Ilov3uCore:1 <personal-1>"));
  assert.ok(!all.some((l) => l.startsWith("core/target/") || l.startsWith("core/build/")), "cargo output is not scanned");
  const core = r.check(["--path", "core"]).leaks;
  assert.deepEqual(core.filter((l) => !l.includes("(file name)")), ["core/crates/ilov3u-crypto/src/lib.rs:1 <personal-1>"]);
  assert.ok(r.check(["--dist-only"]).leaks.some((l) => l.startsWith("ios/Core/Ilov3uCore.xcframework/")));
});

test("the allowlist suppresses only its own file and label, and needs a reason", (t) => {
  const r = repo();
  t.after(r.cleanup);
  r.write("docs/x.md", "quuxly zebracorn\n");
  r.write("scripts/leak-allowlist.json", JSON.stringify([{ file: "docs/*.md", label: "<personal-2>", count: 1, reason: "test" }]));
  r.commit();
  const { leaks, allowed } = r.check();
  assert.equal(allowed, 2); // the working tree and the history copy
  assert.ok(leaks.includes("docs/x.md:1 <personal-1>"));
  assert.ok(!leaks.some((l) => l.endsWith("<personal-2>")));
  r.write("scripts/leak-allowlist.json", JSON.stringify([{ file: "docs/*.md", label: "<personal-2>", count: 1 }]));
  assert.throws(() => r.check(), /reason/);
  r.write("scripts/leak-allowlist.json", JSON.stringify([{ file: "docs/*.md", label: "<personal-2>", reason: "test" }]));
  assert.throws(() => r.check(), /count/);
});

test("an allowlist entry is pinned to a count: a new hit beside the known one fails", (t) => {
  const r = repo();
  t.after(r.cleanup);
  r.write("docs/x.md", "quuxly\n");
  r.write("scripts/leak-allowlist.json", JSON.stringify([{ file: "docs/*.md", label: "<personal-2>", count: 1, reason: "test" }]));
  assert.deepEqual(r.check(["--path", "docs"]).leaks, []);
  r.write("docs/x.md", "quuxly\nand again: quuxly\n");
  const { leaks, allowed } = r.check(["--path", "docs"]);
  assert.equal(allowed, 0);
  assert.deepEqual(leaks, ["docs/x.md:1 <personal-2> (over the allowlisted count)", "docs/x.md:2 <personal-2> (over the allowlisted count)"]);
  // Each file is counted on its own.
  r.write("docs/x.md", "quuxly\n");
  r.write("docs/y.md", "quuxly\n");
  assert.equal(r.check(["--path", "docs"]).allowed, 2);
});

// A minimal 64-bit Mach-O: one LC_CODE_SIGNATURE load command pointing at `signature`, after `body`.
function machO(body, signature) {
  const head = Buffer.alloc(48);
  head.writeUInt32LE(0xfeedfacf, 0);
  head.writeUInt32LE(1, 16); // ncmds
  head.writeUInt32LE(16, 20); // sizeofcmds
  head.writeUInt32LE(0x1d, 32); // LC_CODE_SIGNATURE
  head.writeUInt32LE(16, 36);
  const text = Buffer.from(body);
  head.writeUInt32LE(48 + text.length, 40); // dataoff
  head.writeUInt32LE(Buffer.byteLength(signature), 44); // datasize
  return Buffer.concat([head, text, Buffer.from(signature)]);
}

test("Apple's signing parts (setup 2a, U2): a Mach-O's code signature is its own place, so only there and in a profile may the team id be allowed", (t) => {
  const r = repo();
  t.after(r.cleanup);
  r.commit();
  const signature = "úÞ\fÀ entitlements: zebracorn.love.ilov3u.app\nteam zebracorn\ncert OU=zebracorn\n";
  r.write("out/App.app/App", machO("plain code\n", signature));
  r.write("out/App.app/PlugIns/W.appex/embedded.mobileprovision", "<string>zebracorn</string>\n<string>zebracorn</string>\n<string>zebracorn</string>\n");
  // Without an allowlist each place fails on its own, the signature under its own name.
  let leaks = r.check(["--path", "out/App.app"]).leaks;
  assert.ok(leaks.some((l) => l.startsWith("App.app/App#code-signature:") && l.endsWith("<personal-1>")), leaks.join("\n"));
  assert.ok(!leaks.some((l) => /^App\.app\/App:\d/.test(l)), "the body alone is clean");
  assert.ok(leaks.some((l) => l.startsWith("App.app/PlugIns/W.appex/embedded.mobileprovision:")));
  // The allowlist lets the label through in Apple's parts, as often as Apple writes it ("any").
  r.write(
    "scripts/leak-allowlist.json",
    JSON.stringify([
      { file: "App.app/**/embedded.mobileprovision", label: "<personal-1>", count: "any", reason: "test" },
      { file: "App.app/**/*#code-signature", label: "<personal-1>", count: "any", reason: "test" },
    ]),
  );
  let result = r.check(["--path", "out/App.app"]);
  assert.deepEqual(result.leaks, []);
  assert.equal(result.allowed, 6);
  // The same word in the binary's own bytes, outside the signature, still fails; so does another label in the signature.
  r.write("out/App.app/App", machO("plain code\nzebracorn in the code\n", `${signature}quuxly\n`));
  result = r.check(["--path", "out/App.app"]);
  assert.ok(result.leaks.includes("App.app/App:2 <personal-1>"), result.leaks.join("\n"));
  assert.ok(result.leaks.some((l) => l.startsWith("App.app/App#code-signature:") && l.endsWith("<personal-2>")));
  assert.ok(!result.leaks.some((l) => l.startsWith("App.app/App#code-signature:") && l.endsWith("<personal-1>")));
  // The build output gets the same split.
  r.write("dist/bin/tool", machO("ok\n", signature));
  assert.ok(r.check(["--dist-only"]).leaks.some((l) => l.startsWith("dist/bin/tool#code-signature:")));
  // "any" is the only word a count may be.
  r.write("scripts/leak-allowlist.json", JSON.stringify([{ file: "x", label: "<personal-1>", count: "lots", reason: "test" }]));
  assert.throws(() => r.check(["--path", "out/App.app"]), /count/);
});

test("codeSignatureRanges reads thin and fat Mach-O files, and nothing else", async () => {
  const { codeSignatureRanges, splitCodeSignature } = await import("./check-leaks.mjs");
  const thin = machO("abc\n", "SIGNATURE");
  assert.deepEqual(codeSignatureRanges(thin), [[52, 61]]);
  const fat = Buffer.alloc(8 + 20 + 4);
  fat.writeUInt32BE(0xcafebabe, 0);
  fat.writeUInt32BE(1, 4);
  fat.writeUInt32BE(32, 16); // the slice's offset
  fat.writeUInt32BE(thin.length, 20);
  const both = Buffer.concat([fat, thin]);
  assert.deepEqual(codeSignatureRanges(both), [[32 + 52, 32 + 61]]);
  // A Java class file starts with the fat magic; its "count" is a version number.
  assert.deepEqual(codeSignatureRanges(Buffer.concat([Buffer.from([0xca, 0xfe, 0xba, 0xbe, 0, 0, 0, 0x3d]), Buffer.alloc(40)])), []);
  assert.deepEqual(codeSignatureRanges(Buffer.from("just some text, long enough to be read as a header")), []);
  // A signature past the end of the file is no signature.
  const broken = Buffer.from(thin);
  broken.writeUInt32LE(9999, 44);
  assert.deepEqual(codeSignatureRanges(broken), []);
  const { body, signatures } = splitCodeSignature(thin);
  assert.equal(body.length, thin.length);
  assert.equal(signatures[0].toString(), "SIGNATURE");
  assert.equal(body.subarray(52).toString(), "\0".repeat(9));
});

test("fails closed without the words file", (t) => {
  const r = repo();
  t.after(r.cleanup);
  fs.rmSync(r.words);
  assert.throws(() => r.check(), /failing closed/);
});

test("--staged checks staged files and the pending author; --msg-file checks the message", (t) => {
  const r = repo();
  t.after(r.cleanup);
  r.commit();
  r.write("new.txt", "zebracorn\n");
  r.git("add", "new.txt");
  assert.ok(r.check(["--staged"]).leaks.includes("new.txt:1 <personal-1>"));
  const msg = path.join(r.dir, "MSG");
  fs.writeFileSync(msg, "# quuxly in a comment is ignored\nfine\n");
  assert.equal(r.check(["--msg-file", msg]).leaks.length, 0);
  fs.writeFileSync(msg, "about quuxly\n");
  assert.ok(r.check(["--msg-file", msg]).leaks.includes("commit message:1 <personal-2>"));
});

test("scanBuffer reports each line once per label", () => {
  const words = parseWords(WORDS);
  assert.deepEqual(scanBuffer("zebracorn zebracorn\nzebracorn", words), [
    { line: 1, label: "<personal-1>" },
    { line: 2, label: "<personal-1>" },
  ]);
});

// Removed copy is caught by hash (scripts/leak-hashes.json), never by its words. A made-up phrase here.
const PHRASE = "Every purple kettle hums softly beside the quiet orchard gate tonight";
const SALT = "test-salt\n";
function hashDoc(phrase = PHRASE) {
  const { hashes, quick } = hashPhrase(phrase, { salt: SALT, window: 6 });
  return { salt: SALT, window: 6, entries: [{ label: "<copy-1>", reason: "test", hashes, quick }] };
}

test("a hashed phrase is found in any case, layout, markup or punctuation, but not five of its words", () => {
  const doc = hashDoc();
  assert.equal(doc.entries[0].hashes.length, 6); // 11 words -> 6 runs of 6
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "leak-hashes-"));
  try {
    fs.mkdirSync(path.join(dir, "scripts"));
    fs.writeFileSync(path.join(dir, "scripts", "leak-hashes.json"), JSON.stringify(doc));
    const hashes = loadHashes(dir);
    assert.deepEqual(scanHashes("a\n<p>Every PURPLE kettle,\n  hums <em>softly</em> beside!</p>", hashes), [{ line: 2, label: "<copy-1>" }]);
    assert.deepEqual(scanHashes(Buffer.from("the quiet orchard gate tonight and beside", "utf16le"), hashes), []);
    assert.equal(scanHashes(Buffer.from("...hums softly beside the quiet orchard...", "utf16le"), hashes).length, 1);
    assert.deepEqual(scanHashes("purple kettle hums softly beside", hashes), []);
    assert.deepEqual(scanHashes("every purple kettle hums softly besides", hashes), []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("a hashed phrase anywhere in history fails, though a later commit removed it; the output never has its words", (t) => {
  const r = repo();
  t.after(r.cleanup);
  r.write("scripts/leak-hashes.json", JSON.stringify(hashDoc()));
  r.write("src/pin.jsx", `<p>\n  ${PHRASE}\n</p>\n`);
  r.commit("add");
  r.write("src/pin.jsx", "<p>a neutral line</p>\n");
  r.commit("neutral");
  const { leaks, out } = r.check();
  assert.ok(leaks.some((l) => / src\/pin\.jsx:2 <copy-1>$/.test(l)), out);
  assert.ok(!leaks.some((l) => l.startsWith("src/pin.jsx:")), "the working tree is clean");
  for (const word of PHRASE.toLowerCase().split(" ")) assert.ok(!out.toLowerCase().includes(` ${word} `));
});

test("--hash-phrase prints only hashes; leak-hashes.json fails closed when malformed", (t) => {
  const r = repo();
  t.after(r.cleanup);
  r.write("scripts/leak-hashes.json", JSON.stringify({ salt: SALT, window: 6, entries: [] }));
  const phrase = path.join(r.dir, "..", `${path.basename(r.dir)}-phrase.txt`);
  fs.writeFileSync(phrase, PHRASE);
  t.after(() => fs.rmSync(phrase, { force: true }));
  const { out } = r.check(["--hash-phrase", phrase]);
  assert.deepEqual(JSON.parse(out), { hashes: hashDoc().entries[0].hashes, quick: hashDoc().entries[0].quick });
  assert.ok(!/kettle|orchard/i.test(out));
  assert.throws(() => r.check(), /needs "entries"/);
  const bad = hashDoc();
  bad.entries[0].hashes = ["not-a-hash"];
  r.write("scripts/leak-hashes.json", JSON.stringify(bad));
  assert.throws(() => r.check(), /64 hex/);
  r.write("scripts/leak-hashes.json", "{");
  assert.throws(() => r.check(), /not valid JSON/);
});

test("the committed leak-hashes.json holds hashes only, and loads", () => {
  const root = path.join(path.dirname(new URL(import.meta.url).pathname), "..");
  const doc = JSON.parse(fs.readFileSync(path.join(root, "scripts", "leak-hashes.json"), "utf8"));
  const loaded = loadHashes(root);
  assert.ok(loaded.table.size >= 1);
  for (const entry of doc.entries) {
    assert.deepEqual(Object.keys(entry).sort(), ["hashes", "label", "quick", "reason"]);
    assert.ok(entry.hashes.every((h) => /^[0-9a-f]{64}$/.test(h)));
    assert.ok(entry.quick.every((q) => /^[0-9a-f]{8}$/.test(q)));
  }
});

test("the committed allowlist lets the owner's name and the team id through only where Apple writes them (setup 2a U2, 2b U1)", () => {
  const root = path.join(path.dirname(new URL(import.meta.url).pathname), "..");
  const allow = JSON.parse(fs.readFileSync(path.join(root, "scripts", "leak-allowlist.json"), "utf8"));
  const places = (label) =>
    allow
      .filter((a) => a.label === label)
      .map((a) => `${a.file} ${a.count}`)
      .sort();
  const signing = ["App.app/**/*#code-signature any", "App.app/**/embedded.mobileprovision any"];
  // The owner's name: the signing certificate's holder, in the profiles and the code signatures only
  // (the licences file's two lines are a third-party author whose name matches the same pattern).
  assert.deepEqual(places("<personal-2>"), [...signing, "App.app/public/licences.txt 1", "dist*/licences.txt 1"].sort());
  // The team id: the same two places, and the one line of the association file.
  assert.deepEqual(places("<personal-8>"), [...signing, "dist/.well-known/apple-app-site-association 1"].sort());
  // "any" is for Apple's signing parts only.
  assert.deepEqual(allow.filter((a) => a.count === "any" && !/^App\.app\/\*\*\/(\*#code-signature|embedded\.mobileprovision)$/.test(a.file)), []);
});

// Credentials (lists/84). The key text is put together here, so this file never holds one.
const DASHES = "-".repeat(5);
const PEM_HEAD = `${DASHES}BEGIN PRIVATE KEY${DASHES}`;
const PEM = `${PEM_HEAD}\nMIGTAgEAMBMGByqGSM49AwEHBHkwdwIBAQQg${"Q".repeat(40)}\n${DASHES}END PRIVATE KEY${DASHES}\n`;
const ISSUER = "00000000-1111-2222-3333-444444444444\n";

test("credentials (lists/84): a key file, an issuer.txt or a PEM private key in the repository fails, never showing it", (t) => {
  const r = repo();
  t.after(r.cleanup);
  r.write("keys/AuthKey_TEST123456.p8", PEM);
  r.write("ops/issuer.txt", ISSUER);
  r.write("other/ApiKey_ABC.p8", "x");
  r.write("src/conf.js", `export const key = ${JSON.stringify(PEM)};\n`); // escaped newlines, as in JSON or code
  r.write("src/pem.js", `export const HEAD = "${PEM_HEAD}";\n`); // only naming the line: fine
  r.write("docs/keys.md", "the key lives in ~/.appstoreconnect/ilov3u/AuthKey_<id>.p8 with issuer.txt\n"); // only naming the files: fine
  r.commit();
  const { leaks, out } = r.check();
  for (const line of [
    "keys/AuthKey_TEST123456.p8 (file name):1 secret-key-file",
    "keys/AuthKey_TEST123456.p8:1 secret-private-key",
    "ops/issuer.txt (file name):1 secret-issuer-file",
    "other/ApiKey_ABC.p8 (file name):1 secret-key-file",
    "src/conf.js:1 secret-private-key",
  ])
    assert.ok(leaks.includes(line), `${line}\n${out}`);
  assert.ok(!leaks.some((l) => l.startsWith("src/pem.js") || l.startsWith("docs/keys.md")), out);
  assert.ok(!out.includes("MIGTAgEA") && !out.includes("444444444444"), "the output never shows the key or the issuer");
});

test("credentials (lists/84): a key removed from the repository still fails from history; staged files and commit messages too", (t) => {
  const r = repo();
  t.after(r.cleanup);
  r.write("AuthKey_OLD.p8", PEM);
  r.commit();
  r.git("rm", "-q", "AuthKey_OLD.p8");
  r.commit("removed");
  const { leaks } = r.check();
  assert.ok(leaks.some((l) => /^commit [0-9a-f]{12} AuthKey_OLD\.p8 \(file name\):1 secret-key-file$/.test(l)), leaks.join("\n"));
  assert.ok(leaks.some((l) => /^commit [0-9a-f]{12} AuthKey_OLD\.p8:1 secret-private-key$/.test(l)), leaks.join("\n"));
  r.write("tools/issuer.txt", ISSUER);
  r.git("add", "tools/issuer.txt");
  assert.ok(r.check(["--staged"]).leaks.includes("tools/issuer.txt (file name):1 secret-issuer-file"));
  const msg = path.join(r.dir, "MSG");
  fs.writeFileSync(msg, `oops\n${PEM}`);
  assert.ok(r.check(["--msg-file", msg]).leaks.includes("commit message:2 secret-private-key"));
});

test("credentials (lists/84): in the build output and in an archive (--path), by name and by bytes inside a binary", (t) => {
  const r = repo();
  t.after(r.cleanup);
  r.commit();
  r.write("dist/AuthKey_X1.p8", "x");
  r.write("dist-app/issuer.txt", ISSUER);
  assert.ok(r.check(["--dist-only"]).leaks.includes("dist/AuthKey_X1.p8 (file name):1 secret-key-file"));
  assert.ok(r.check(["--dist-only"]).leaks.includes("dist-app/issuer.txt (file name):1 secret-issuer-file"));
  r.write("out/App.xcarchive/Products/Applications/App.app/App", Buffer.concat([Buffer.from([0xcf, 0xfa, 0xed, 0xfe, 0, 0]), Buffer.from(PEM), Buffer.from([0, 7])]));
  r.write("out/App.xcarchive/Products/Applications/App.app/public/issuer.txt", ISSUER);
  r.write("out/App.xcarchive/Products/Applications/App.app/AuthKey_Y.p8", "x");
  const { leaks } = r.check(["--path", "out/App.xcarchive"]);
  assert.ok(leaks.includes("App.xcarchive/Products/Applications/App.app/App:1 secret-private-key"), leaks.join("\n"));
  assert.ok(leaks.includes("App.xcarchive/Products/Applications/App.app/public/issuer.txt (file name):1 secret-issuer-file"));
  assert.ok(leaks.includes("App.xcarchive/Products/Applications/App.app/AuthKey_Y.p8 (file name):1 secret-key-file"));
});

test("credentials (lists/84): no allowlist entry lets one through", (t) => {
  const r = repo();
  t.after(r.cleanup);
  r.write("keys/AuthKey_Z.p8", PEM);
  r.write("scripts/leak-allowlist.json", JSON.stringify([{ file: "keys/**", label: "secret-key-file", count: "any", reason: "test" }]));
  r.commit();
  assert.throws(() => r.check(), /can't be allowlisted/);
  r.write("scripts/leak-allowlist.json", JSON.stringify([{ file: "**", label: "<personal-1>", count: "any", reason: "test" }]));
  r.commit();
  assert.ok(r.check().leaks.includes("keys/AuthKey_Z.p8 (file name):1 secret-key-file"));
});

test("run through a symlinked path (macOS's /tmp), the check still runs and fails: it never exits 0 unchecked", async (t) => {
  const { spawnSync } = await import("node:child_process");
  const r = repo();
  t.after(r.cleanup);
  r.write("a.txt", "zebracorn\n");
  r.commit();
  const link = path.join(r.dir, "linked-check-leaks.mjs");
  fs.symlinkSync(path.join(path.dirname(new URL(import.meta.url).pathname), "check-leaks.mjs"), link);
  const run = spawnSync(process.execPath, [link], { cwd: r.dir, env: { ...process.env, ILOV3U_LEAK_WORDS: r.words }, encoding: "utf8" });
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.match(run.stdout, /^LEAK a\.txt:1 <personal-1>$/m);
  assert.match(run.stdout, /^check-leaks: .* 2 leak\(s\)/m); // the working tree and the history copy
});

// lists/66 U6: shapes, not counts, for what a build moves around.
test("a names entry allows a hit only inside names of that shape; its count is a warning", (t) => {
  const r = repo();
  t.after(r.cleanup);
  const entry = { file: "out/x.dSYM/Contents/Resources/DWARF/x", label: "<personal-1>", count: 1, names: "^_{1,2}R[0-9A-Za-z_]+$", reason: "test" };
  r.write("scripts/leak-allowlist.json", JSON.stringify([entry]));
  r.write("out/x.dSYM/Contents/Resources/DWARF/x", "__RNvCs1zebracornNt\n_RNvzebracorn2\0");
  let result = r.check(["--path", "out"]);
  assert.deepEqual(result.leaks, []);
  assert.equal(result.allowed, 2);
  assert.equal(result.warnings.length, 1, "two lines where the allowlist says one: a warning");
  assert.match(result.out, /WARNING .* <personal-1>: 2 lines in allowlisted shapes, the allowlist says 1/);
  assert.doesNotMatch(result.out, /zebracorn/, "the names themselves are never printed");
  // The same word anywhere else in the file is still a leak.
  r.write("out/x.dSYM/Contents/Resources/DWARF/x", "__RNvCs1zebracornNt\nhello zebracorn friend\n");
  result = r.check(["--path", "out"]);
  assert.deepEqual(result.leaks, ["out/x.dSYM/Contents/Resources/DWARF/x:2 <personal-1> (not where the allowlist's shape allows it)"]);
  // A split hit (only there with the zero bytes out) isn't a name: refused unless `split` says so.
  r.write("out/x.dSYM/Contents/Resources/DWARF/x", "zebra\0corn\n");
  assert.equal(r.check(["--path", "out"]).leaks.length, 1);
  r.write("scripts/leak-allowlist.json", JSON.stringify([{ ...entry, names: undefined, split: true }]));
  assert.deepEqual(r.check(["--path", "out"]).leaks, []);
  r.write("out/x.dSYM/Contents/Resources/DWARF/x", "zebracorn\n");
  assert.equal(r.check(["--path", "out"]).leaks.length, 1, "split only: a plain one is a leak");
  // A pattern must be a whole name.
  r.write("scripts/leak-allowlist.json", JSON.stringify([{ ...entry, names: "R" }]));
  assert.throws(() => r.check(["--path", "out"]), /whole-name pattern/);
});

test("a dSYM entry's count is a warning; any other file's still fails", (t) => {
  const r = repo();
  t.after(r.cleanup);
  r.write("scripts/leak-allowlist.json", JSON.stringify([
    { file: "out/x.dSYM/**", label: "<personal-1>", count: 1, reason: "test" },
    { file: "out/y.txt", label: "<personal-1>", count: 1, reason: "test" },
  ]));
  r.write("out/x.dSYM/a", "zebracorn\nzebracorn\n");
  r.write("out/y.txt", "zebracorn\nzebracorn\n");
  const result = r.check(["--path", "out"]);
  assert.deepEqual(result.leaks, ["out/y.txt:1 <personal-1> (over the allowlisted count)", "out/y.txt:2 <personal-1> (over the allowlisted count)"]);
  assert.equal(result.warnings.length, 1);
});

// #299 B2: a thin 64-bit Mach-O with a __DWARF segment of two sections, __debug_info (bytes 300 to
// 400) and __debug_str (400 to 500), each part of `parts` written at its offset.
function dwarfFile(parts) {
  const buf = Buffer.alloc(520, 0x11);
  buf.writeUInt32LE(0xfeedfacf, 0);
  buf.writeUInt32LE(1, 16); // ncmds
  buf.writeUInt32LE(72 + 2 * 80, 20);
  const seg = 32;
  buf.writeUInt32LE(0x19, seg);
  buf.writeUInt32LE(72 + 2 * 80, seg + 4);
  buf.write("__DWARF", seg + 8, "latin1");
  buf.fill(0, seg + 8 + 7, seg + 24);
  buf.writeUInt32LE(2, seg + 64);
  [["__debug_info", 300], ["__debug_str", 400]].forEach(([name, offset], i) => {
    const o = seg + 72 + i * 80;
    buf.fill(0, o, o + 80);
    buf.write(name, o, "latin1");
    buf.write("__DWARF", o + 16, "latin1");
    buf.writeBigUInt64LE(100n, o + 40);
    buf.writeUInt32LE(offset, o + 48);
  });
  for (const [at, text] of parts) buf.write(text, at, "latin1");
  return buf;
}

test("build 16: the symbol table's records can be named like a section; the string table beside them can't", async (t) => {
  const { machoSections } = await import("./check-leaks.mjs");
  const file = "out/x.dSYM/Contents/Resources/DWARF/x";
  // LC_SYMTAB after the segment: 3 records of 16 bytes at 510, the string table right after them at 558.
  const withSymtab = (parts) => {
    const buf = Buffer.concat([dwarfFile([]), Buffer.alloc(100, 1)]);
    buf.writeUInt32LE(2, 16);
    [0x2, 24, 510, 3, 558, 40].forEach((value, i) => buf.writeUInt32LE(value, 264 + i * 4));
    for (const [at, text] of parts) buf.write(text, at, "latin1");
    return buf;
  };
  assert.deepEqual(machoSections(withSymtab([])).filter((s) => s.section === "__symtab"), [{ name: "__LINKEDIT,__symtab", section: "__symtab", from: 510, to: 558 }]);
  const r = repo();
  t.after(r.cleanup);
  r.write("scripts/leak-allowlist.json", JSON.stringify([{ file, label: "<personal-1>", count: 1, section: ["__DWARF,__debug_info", "__LINKEDIT,__symtab"], reason: "test" }]));
  r.write(file, withSymtab([[520, "zebracorn"]]));
  assert.deepEqual(r.check(["--path", "out"]).leaks, []);
  r.write(file, withSymtab([[565, "zebracorn"]]));
  assert.equal(r.check(["--path", "out"]).leaks.length, 1);
  // lists/148: each table with its own hard count: two and one pass, and neither can use the other's.
  const own = (section, count) => r.write("scripts/leak-allowlist.json", JSON.stringify([{ file, label: "<personal-1>", count, section, reason: "test" }]));
  own({ "__DWARF,__debug_info": 2, "__LINKEDIT,__symtab": 1 }, 3);
  r.write(file, withSymtab([[310, "zebracorn"], [350, "zebracorn"], [520, "zebracorn"]]));
  assert.deepEqual(r.check(["--path", "out"]).leaks, []);
  r.write(file, withSymtab([[310, "zebracorn"], [520, "zebracorn"], [540, "zebracorn"]]));
  assert.match(r.check(["--path", "out"]).leaks.join(), /2 in __LINKEDIT,__symtab, the allowlist says 1/);
  r.write(file, withSymtab([[310, "zebracorn"], [330, "zebracorn"], [350, "zebracorn"]]));
  assert.match(r.check(["--path", "out"]).leaks.join(), /3 in __DWARF,__debug_info, the allowlist says 2/);
  r.write(file, withSymtab([[310, "zebracorn"], [565, "zebracorn"]]));
  assert.ok(r.check(["--path", "out"]).leaks.length > 0, "the string table: a leak");
  // The counts are whole numbers and `count` is their sum.
  for (const [section, count] of [[{ __debug_info: 2, __symtab: 1 }, 4], [{ __debug_info: "any" }, 1], [{ __debug_info: 0, __symtab: 1 }, 1], [{}, 1]]) {
    own(section, count);
    assert.throws(() => r.check(["--path", "out"]), /its own whole-number count|Mach-O section/);
  }
});

test("#299 B2 a section entry allows matches only inside its Mach-O section, plain, and its count is a hard limit", async (t) => {
  const { machoSections } = await import("./check-leaks.mjs");
  const file = "out/x.dSYM/Contents/Resources/DWARF/x";
  const sections = machoSections(dwarfFile([]));
  assert.deepEqual(sections.map(({ name, from, to }) => [name, from, to]), [["__DWARF,__debug_info", 300, 400], ["__DWARF,__debug_str", 400, 500]]);
  assert.deepEqual(machoSections(Buffer.from("not a mach-o file, just some text here")), []);

  const r = repo();
  t.after(r.cleanup);
  const entry = { file, label: "<personal-1>", count: 2, section: "__DWARF,__debug_info", reason: "test" };
  r.write("scripts/leak-allowlist.json", JSON.stringify([entry]));
  // Two matches inside __debug_info (on two lines and on one line): through.
  r.write(file, dwarfFile([[310, "zebracorn"], [330, "\n"], [350, "zebracorn"]]));
  let result = r.check(["--path", "out"]);
  assert.deepEqual(result.leaks, []);
  assert.equal(result.allowed, 2);
  assert.deepEqual(result.warnings, []);
  r.write(file, dwarfFile([[310, "zebracorn"], [350, "zebracorn"]]));
  assert.deepEqual(r.check(["--path", "out"]).leaks, []);
  // A third match in the section: a leak, not a dSYM count warning.
  r.write(file, dwarfFile([[310, "zebracorn"], [330, "\n"], [350, "zebracorn"], [360, "\n"], [370, "zebracorn"]]));
  result = r.check(["--path", "out"]);
  assert.equal(result.leaks.length, 3);
  assert.ok(result.leaks.every((line) => /over the allowlisted count: 3 in the section, the allowlist says 2/.test(line)));
  assert.doesNotMatch(result.out, /zebracorn/);
  // One in any other section, or outside every section: a leak.
  r.write(file, dwarfFile([[310, "zebracorn"], [330, "\n"], [420, "zebracorn"]]));
  assert.deepEqual(r.check(["--path", "out"]).leaks, [`${file}:2 <personal-1> (not where the allowlist's shape allows it)`]);
  r.write(file, dwarfFile([[310, "zebracorn"], [330, "\n"], [505, "zebracorn"]]));
  assert.equal(r.check(["--path", "out"]).leaks.length, 1);
  // Plain shape: a match across separate C strings (zero bytes taken out) is a leak, even inside.
  r.write(file, dwarfFile([[310, "zebra\0corn"]]));
  assert.equal(r.check(["--path", "out"]).leaks.length, 1);
  // The bare section name works too; a file that isn't a Mach-O has no sections: a leak.
  r.write("scripts/leak-allowlist.json", JSON.stringify([{ ...entry, section: "__debug_info" }]));
  r.write(file, dwarfFile([[310, "zebracorn"]]));
  assert.deepEqual(r.check(["--path", "out"]).leaks, []);
  r.write(file, "zebracorn\n");
  assert.equal(r.check(["--path", "out"]).leaks.length, 1);
  // lists/100: a list of sections: matches in any of them count together, and the count still holds.
  r.write("scripts/leak-allowlist.json", JSON.stringify([{ ...entry, section: ["__DWARF,__debug_info", "__DWARF,__debug_str"] }]));
  r.write(file, dwarfFile([[310, "zebracorn"], [330, "\n"], [420, "zebracorn"]]));
  assert.deepEqual(r.check(["--path", "out"]).leaks, []);
  r.write(file, dwarfFile([[310, "zebracorn"], [330, "\n"], [350, "zebracorn"], [360, "\n"], [420, "zebracorn"]]));
  assert.equal(r.check(["--path", "out"]).leaks.length, 3, "three in the two sections: over the count of 2");
  r.write(file, dwarfFile([[310, "zebracorn"], [330, "\n"], [505, "zebracorn"]]));
  assert.equal(r.check(["--path", "out"]).leaks.length, 1, "outside both: a leak");
  r.write("scripts/leak-allowlist.json", JSON.stringify([{ ...entry, section: ["__debug_info", "debug str"] }]));
  assert.throws(() => r.check(["--path", "out"]), /Mach-O section/);
  r.write("scripts/leak-allowlist.json", JSON.stringify([{ ...entry, section: [] }]));
  assert.throws(() => r.check(["--path", "out"]), /Mach-O section/);
  // A section entry needs a real section name and a whole-number count.
  r.write("scripts/leak-allowlist.json", JSON.stringify([{ ...entry, section: "debug info" }]));
  assert.throws(() => r.check(["--path", "out"]), /Mach-O section/);
  r.write("scripts/leak-allowlist.json", JSON.stringify([{ ...entry, count: "any" }]));
  assert.throws(() => r.check(["--path", "out"]), /whole-number "count"/);
});

test("a code signature's digests aren't scanned; its identifier, entitlements and certificates are", async () => {
  const { withoutDigests } = await import("./check-leaks.mjs");
  // A SuperBlob with one CodeDirectory: identifier "app.zebracorn", then 1 special and 2 code
  // slots of 32 bytes, the second code slot holding the word (random hash bytes can).
  const ident = Buffer.from("app.zebracorn\0");
  const cdHeader = 44;
  const identOffset = cdHeader;
  const hashOffset = identOffset + ident.length + 32; // one special slot before it
  const cdLength = hashOffset + 2 * 32;
  const cd = Buffer.alloc(cdLength);
  cd.writeUInt32BE(0xfade0c02, 0);
  cd.writeUInt32BE(cdLength, 4);
  cd.writeUInt32BE(0x20400, 8);
  cd.writeUInt32BE(hashOffset, 16);
  cd.writeUInt32BE(identOffset, 20);
  cd.writeUInt32BE(1, 24);
  cd.writeUInt32BE(2, 28);
  cd.writeUInt8(32, 36);
  ident.copy(cd, identOffset);
  Buffer.from("zebracorn").copy(cd, hashOffset + 32 + 4);
  const entitlements = Buffer.from("<key>group.zebracorn</key>");
  const sig = Buffer.alloc(12 + 2 * 8 + cd.length + entitlements.length);
  sig.writeUInt32BE(0xfade0cc0, 0);
  sig.writeUInt32BE(sig.length, 4);
  sig.writeUInt32BE(2, 8);
  sig.writeUInt32BE(0, 12);
  sig.writeUInt32BE(28, 16);
  sig.writeUInt32BE(5, 20);
  sig.writeUInt32BE(28 + cd.length, 24);
  cd.copy(sig, 28);
  entitlements.copy(sig, 28 + cd.length);
  const words = parseWords(WORDS);
  const count = (buf) => (buf.toString("latin1").match(/zebracorn/g) ?? []).length;
  assert.equal(count(sig), 3);
  const cleaned = withoutDigests(sig);
  assert.equal(count(cleaned), 2, "the identifier and the entitlements are still read");
  assert.equal(cleaned.length, sig.length);
  assert.equal(count(sig), 3, "a copy: the file's own bytes are untouched");
  assert.equal(scanBuffer(cleaned, words).length, 1, "one line, still a hit");
  assert.equal(withoutDigests(Buffer.from("not a signature")).toString(), "not a signature");
});

test("request 646: two entries for one label, one plain and one split, each hold their own shape and count", (t) => {
  const file = "out/x.dSYM/Contents/Resources/DWARF/x";
  const r = repo();
  t.after(r.cleanup);
  const entry = { file, label: "<personal-1>", count: 1, section: "__DWARF,__debug_info", reason: "test" };
  r.write("scripts/leak-allowlist.json", JSON.stringify([entry, { ...entry, split: true }]));
  const leaks = (parts) => (r.write(file, dwarfFile(parts)), r.check(["--path", "out"]).leaks.length);
  const plain = [310, "zebracorn"], split = [350, "zebra\0corn"], line = [335, "\n"];
  assert.equal(leaks([]), 0);
  assert.equal(leaks([plain]), 0);
  assert.equal(leaks([split]), 0);
  assert.equal(leaks([plain, line, split]), 0, "one of each");
  assert.ok(leaks([plain, line, [350, "zebracorn"]]) > 0, "two plain ones");
  assert.ok(leaks([[310, "zebra\0corn"], line, split]) > 0, "two split ones");
  assert.ok(leaks([plain, line, [420, "zebracorn"]]) > 0, "one among the strings");
  assert.ok(leaks([[420, "zebra\0corn"]]) > 0, "a split one among the strings");
});
