#!/bin/sh
# Runs the MLS interop vectors (mlswg/mls-implementations, pinned by commit and sha256 in
# core/vectors/mls-interop.json, never committed) against the OpenMLS pinned in core/Cargo.lock, for
# suite 0x0001 only.
#
# OpenMLS's KAT runners for these files are its own unit tests, and not all are public API (the
# message-protection runner is #[cfg(test)], the welcome one crate-private). So this script:
#   1. fetches the vectors into a git-ignored cache (core/target/mls-vectors/<commit>/) and checks
#      each file's sha256 (core/scripts/mls-vectors.mjs); offline, it skips with a message;
#   2. finds the pinned openmls source exactly as cargo downloaded and checksummed it for
#      core/Cargo.lock;
#   3. copies it to core/target/mls-interop, with the vectors, filtered to cipher_suite 1, in its
#      test_vectors/ folder;
#   4. runs OpenMLS's own KAT tests there, with the Cargo.lock that OpenMLS ships (--locked).
#
# Needs cargo (core/rust-toolchain.toml) and node. Usage: sh core/scripts/mls-interop.sh
# OpenMLS builds its unit tests with its test-utils feature, as its own CI does.
set -eu

CORE=$(cd "$(dirname "$0")/.." && pwd)
WORK="$CORE/target/mls-interop"

STATUS=0
VECTORS=$(node "$CORE/scripts/mls-vectors.mjs") || STATUS=$?
if [ "$STATUS" -eq 3 ]; then
  echo "mls-interop: SKIPPED (offline): no MLS interop vectors to run; nothing was tested"
  exit 0
fi
[ "$STATUS" -eq 0 ] || exit "$STATUS"

MANIFEST=$(cd "$CORE" && cargo metadata --format-version 1 --locked | node -e '
let s = ""; process.stdin.on("data", (d) => (s += d)).on("end", () => {
  const pkgs = JSON.parse(s).packages.filter((p) => p.name === "openmls" && p.source && p.source.startsWith("registry+"));
  if (pkgs.length !== 1) { console.error("mls-interop: expected exactly one registry openmls in Cargo.lock"); process.exit(1); }
  console.log(pkgs[0].manifest_path);
});')
SRC=$(dirname "$MANIFEST")
VERSION=$(basename "$SRC")
echo "mls-interop: pinned $VERSION from $SRC"

rm -rf "$WORK"
mkdir -p "$WORK"
cp -R "$SRC" "$WORK/$VERSION"
CRATE="$WORK/$VERSION"
chmod -R u+w "$CRATE"
# Two additions to the manifest: put back upstream's own dev-dependency on itself with test-utils
# (openmls's Cargo.toml.orig has it; publishing strips path dev-dependencies), which its tests name
# the crate by; and make the copy its own workspace root, so cargo doesn't adopt it into core/.
grep -q '^\[dev-dependencies.openmls\]' "$CRATE/Cargo.toml.orig" ||
  { echo "mls-interop: upstream's manifest no longer has the self dev-dependency"; exit 1; }
printf '\n[dev-dependencies.openmls]\npath = "."\nfeatures = ["test-utils"]\n\n[workspace]\n' >> "$CRATE/Cargo.toml"
mkdir -p "$CRATE/test_vectors"

node - "$VECTORS" "$CRATE/test_vectors" <<'EOF'
const fs = require("fs"), path = require("path");
const [from, to] = process.argv.slice(2);
const inner = {
  "key-schedule.json": (c) => `${c.epochs.length} epochs`,
  "secret-tree.json": (c) => `${c.leaves.length} leaves, ${c.leaves.reduce((n, l) => n + l.length, 0)} generations`,
  "message-protection.json": () => "proposal and commit as public and private messages, application as private",
};
for (const file of ["crypto-basics.json", "key-schedule.json", "secret-tree.json", "message-protection.json", "welcome.json"]) {
  const all = JSON.parse(fs.readFileSync(path.join(from, file), "utf8"));
  const suite1 = all.filter((c) => c.cipher_suite === 1);
  if (suite1.length === 0) { console.error(`mls-interop: ${file} has no suite 0x0001 case`); process.exit(1); }
  fs.writeFileSync(path.join(to, file), JSON.stringify(suite1));
  const detail = inner[file] ? ` (${suite1.map(inner[file]).join("; ")})` : "";
  console.log(`mls-interop: ${file}: ${suite1.length} of ${all.length} cases are suite 0x0001${detail}`);
}
// OpenMLS's other KAT tests include their files at compile time. They don't run here, so each gets
// an empty list.
const walk = (d) => fs.readdirSync(d, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const named = new Set();
for (const f of walk(path.join(to, "..", "src")).filter((f) => f.endsWith(".rs"))) {
  for (const m of fs.readFileSync(f, "utf8").matchAll(/test_vectors\/([\w.-]+\.json)/g)) named.add(m[1]);
}
const empty = [...named].filter((f) => !fs.existsSync(path.join(to, f))).sort();
for (const f of empty) fs.writeFileSync(path.join(to, f), "[]");
console.log(`mls-interop: ${empty.length} other KAT files OpenMLS compiles in are left empty (not run)`);
EOF

cd "$CRATE"
LOG="$WORK/test.log"
# The self dev-dependency adds one edge to the Cargo.lock OpenMLS ships. Let cargo add it, touching
# only the workspace package, then check that every locked package (name, version, source,
# checksum) is exactly as shipped.
cp Cargo.lock "$WORK/Cargo.lock.shipped"
cargo update --workspace --quiet
node - "$WORK/Cargo.lock.shipped" Cargo.lock <<'EOF'
const fs = require("fs");
const packages = (file) => fs.readFileSync(file, "utf8").split("[[package]]").slice(1)
  .map((block) => ["name", "version", "source", "checksum"].map((k) => (block.match(new RegExp(`^${k} = "(.*)"$`, "m")) || [])[1] || "").join(" "))
  .sort();
const [shipped, now] = process.argv.slice(2).map(packages);
if (JSON.stringify(shipped) !== JSON.stringify(now)) { console.error("mls-interop: the lock file's packages changed"); process.exit(1); }
console.log(`mls-interop: ${now.length} packages locked exactly as OpenMLS ships them`);
EOF
CARGO_TARGET_DIR="$WORK/target" cargo test --locked --lib --features test-utils -- \
  kat_crypto_basics::read_test_vectors \
  key_schedule::read_test_vectors_key_schedule \
  secret_tree::read_test_vectors_st \
  kat_message_protection::read_test_vectors_mp \
  kats::welcome::test_read_vectors \
  > "$LOG" 2>&1 || { tail -40 "$LOG"; echo "mls-interop: FAILED (log: $LOG)"; exit 1; }

grep -E '^test .* \.\.\. ' "$LOG" | sed 's/^/mls-interop: /'
RESULT=$(grep -E '^test result:' "$LOG" | tail -1)
echo "mls-interop: $RESULT"
for kat in kat_crypto_basics key_schedule secret_tree kat_message_protection welcome; do
  grep -Eq "^test .*$kat.* \.\.\. ok$" "$LOG" || { echo "mls-interop: no passing $kat test ran"; exit 1; }
done
if grep -Eq '^test .* \.\.\. FAILED' "$LOG"; then exit 1; fi
echo "mls-interop: OK"
