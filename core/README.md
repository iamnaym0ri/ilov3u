# ilov3u core (Rust)

The end-to-end encryption core (docs/design/ENCRYPTION.md §10). Phase 3a: the crypto crate, the
vectors and the iOS build pipeline. Phase 3b: MLS groups (one per space), pairing and linking, the
recovery join, the commit rules, and the SQLite store. docs/phase-3.md has the record.

| Crate | What |
|---|---|
| `ilov3u-crypto` | ENCRYPTION.md §3–§5: item sealing (HKDF key/nonce/commitment, Padmé, AES-256-GCM), media STREAM (64 KiB chunks), backup wrapping, the vault, the recovery code, the safety code and its QR payload, device certificates. Pure functions, no I/O, no randomness; builds for `wasm32-unknown-unknown`. |
| `ilov3u-mls` | OpenMLS 0.9.2 (pinned) with its RustCrypto provider, suite 0x0001: one group per space with the two account keys in a group-context extension (0xF0A1); device certificates as credentials and the checks on every Welcome, Add, external join and Update (2 accounts, 5 devices each); key packages (10 + a last-resort one, 30 days); founding at pairing, linking, removal, signing out, the recovery join (external commit); the commit rules every receiver enforces, refusals as security warnings. |
| `ilov3u-store` | OpenMLS's `StorageProvider` and the item store on SQLite (rusqlite, bundled): HMAC'd row keys, every value sealed with the store key, the cross-process file lock, a 256 KiB cache, no WAL, `secure_delete`. Native only. |
| `ilov3u-core` | a stub for the engine (sync, push, sending) |
| `ilov3u-ffi` | the Swift surface (uniffi 0.33.0, proc-macro): safety code, QR check, recovery code (the `Core` object comes with the engine) |
| `uniffi-bindgen` | uniffi's generator, built from this workspace at the same version |

## Toolchain

Rust is pinned in `rust-toolchain.toml` (1.100.1, minimal profile, the targets below). On the build
Mac it lives in its own rustup home, shared with nothing else:

```sh
export RUSTUP_HOME="$HOME/ilov3u-agent/tools/rust/rustup" CARGO_HOME="$HOME/ilov3u-agent/tools/rust/cargo"
export PATH="$CARGO_HOME/bin:$PATH"
```

Targets: `x86_64-apple-darwin` (host tests), `x86_64-apple-ios` (the simulator on an Intel Mac),
`aarch64-apple-ios` (the iPhone), `aarch64-apple-ios-sim` (Apple-silicon simulators; builds here,
can't run), `wasm32-unknown-unknown` (the web, later). Also `cargo-deny`.

## Commands (from the repository root)

| | |
|---|---|
| `npm run core:test` | `cargo test` for the workspace, the wasm32 build of `ilov3u-crypto`, `cargo deny check` |
| `npm run core:vectors` | rewrite `core/vectors/*.json` (`--check` is part of `npm test`) |
| `npm run core:interop` | the MLS interop vectors against the pinned OpenMLS, suite 0x0001 |
| `npm run core:licences` | rewrite `core/licences.json` (the crates the framework ships, for `licences.txt`) |
| `npm run core:ios` | build `ios/Core/Ilov3uCore.xcframework` and the Swift bindings. **Run it before building the iOS app**, on a fresh clone and after any change under `core/`: the framework is git-ignored, and the app and all three extensions link it |
| `npm run core:measure` | peak memory and time to process one message from a cold store (release build, `/usr/bin/time -l`) |
| `npm run test:core-ios` | the XCTest that calls the core on the simulator |

## Vectors

- `vectors/*.json`: ilov3u's own, for every scheme in `ilov3u-crypto`, with tamper cases (wrong
  additional data, flipped bytes, reordered and truncated chunks, wrong commitments, bad padding,
  forged certificates, swapped pairing keys and MACs, a swapped linking key). `vectors/generate.mjs` writes them with node:crypto alone: a second
  implementation, sharing no code with the Rust one. `cargo test` and the XCTest check the same bytes.
- `vectors/mls-interop.json`: the IETF MLS working group's interop vectors (crypto-basics,
  key-schedule, secret-tree, message-protection, welcome), pinned by commit and each file's sha256
  and never committed. `scripts/mls-vectors.mjs` fetches them at test time into a git-ignored cache
  (`target/mls-vectors/<commit>/`) and checks them; `scripts/mls-interop.sh` runs their suite
  0x0001 cases through the pinned OpenMLS's own KAT runners, which aren't all public API (see the
  script). Offline, it skips with a message.

## The iOS framework

`scripts/build-xcframework.sh` builds `ilov3u-ffi` for the three iOS targets with
`IPHONEOS_DEPLOYMENT_TARGET=17.0` and `--remap-path-prefix` (no build-machine paths in the binary),
wraps each slice as `Ilov3uCore.framework` (install name `@rpath/Ilov3uCore.framework/Ilov3uCore`,
local symbols stripped, the uniffi header as umbrella header) and makes
`ios/Core/Ilov3uCore.xcframework` (`ios-arm64`, `ios-arm64_x86_64-simulator`; git-ignored). The
generated Swift (`ios/Core/Sources/Ilov3uKit/Ilov3uKit.swift`) is committed; `--check-bindings`
fails if it's stale. `ios/scripts/targets.rb` links the `Ilov3uKit` product into the App target and
all three extensions; Xcode embeds the framework once, in the app.

## Scenario tests

`crates/ilov3u-mls/tests/scenarios.rs` runs whole flows over real SQLite stores and a delivery
service that behaves as the server will (`tests/common`): pairing (and a server that swaps keys),
linking, the recovery join, removal and signing out, refused commits and Welcomes, a commit race,
key-package exhaustion, and two OS processes sharing one store (the test binary runs itself twice).
`crates/ilov3u-store/tests/store.rs` covers the store alone: sealed on disk, the wrong key, the
lock, rollback, and the lock across processes.
