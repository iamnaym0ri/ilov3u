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
