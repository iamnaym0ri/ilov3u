# ilov3u

A little world for two: a private chat, notes and letters, small signals, games to play together
and a shared home screen, for exactly two people. Web app (Vite + React) with an iPhone shell
(Capacitor) and a Hono API on Postgres.

This is phase 0: a clean start from the source app, with its personal content left behind and
placeholders in its place. See [docs/phase-0.md](docs/phase-0.md) for what came over, what is
stubbed and what each later phase picks up, and [docs/design/MIGRATION-MAP.md](docs/design/MIGRATION-MAP.md) for the
keep/drop calls.

## Run it

Node 24 (see `.nvmrc`).

```sh
npm install          # also points git at .githooks (the leak check runs on every commit)
npm run setup        # writes .env.local: ILOV3U_ENV=development and dev-only secrets (never commit it)
npm run dev          # web app + API on http://localhost:5173
```

The server starts only with `ILOV3U_ENV` set to `development`, `test` or `production`, and the first
two only with a local database (docs/design/ACCOUNTS.md section 12). With no `DATABASE_URL`, the API
uses PGlite in `.data/pglite` and applies the migrations in
`server/db/migrations` on start, and seeds a development space of two people. In development the
sign-in screen signs in as either of them (`POST /api/auth/dev/sign-in`, which answers 404 unless
`ILOV3U_ENV` is `development` or `test`); real sign-in is Sign in with Apple and passkeys (docs/design/ACCOUNTS.md).

`npm run serve` serves a built `dist/` and the API together on one port (default 8787).

## Test

```sh
npm test             # the leak check (tree and history), then node --test scripts/test-*.mjs
npm run build        # vite build, the app's web bundle (dist-app/, dist/app-bundle/latest.json), the leak check over both
npm run build:deploy # the same build without the leak check: what Railway runs (it has no words file)
npm run test:pg      # the tests that need real PostgreSQL (several connections at once): scripts/pg/test-*.mjs
```

### Real PostgreSQL for `npm run test:pg`

`npm test` runs on PGlite, which has one connection, so it can't show races between transactions.
`npm run test:pg` starts a throwaway cluster of its own (`scripts/pg/cluster.mjs`: a new temp folder,
127.0.0.1 on a free port, trust auth for that address only, stopped and deleted afterwards) from the
PostgreSQL binaries in **`ILOV3U_PG_BIN`**, a `bin` folder with `initdb`, `pg_ctl` and `postgres`.
Nothing is installed and no running server is touched. Without it the tests stop and say so.

Any PostgreSQL 15 or later works (production runs Supabase's 17). Ways to get one:
- **From source** (what this repository's tests ran on: 17.12, no package manager): download
  `postgresql-17.x.tar.bz2` and its `.sha256` from postgresql.org, check the checksum, then
  `./configure --prefix="$HOME/pg" --without-icu --without-readline && make -j4 && make install`
  and `ILOV3U_PG_BIN="$HOME/pg/bin" npm run test:pg`.
- **Postgres.app** (macOS): `ILOV3U_PG_BIN=/Applications/Postgres.app/Contents/Versions/17/bin`.
- **Homebrew** `postgresql@17`: `ILOV3U_PG_BIN="$(brew --prefix postgresql@17)/bin"`.
- **Linux packages**: `ILOV3U_PG_BIN=/usr/lib/postgresql/17/bin` (Debian and Ubuntu).

## The iPhone app

```sh
npm run build        # the web bundle the app carries (dist-app/)
npx cap sync ios
npm run core:ios     # the Rust core: ios/Core/Ilov3uCore.xcframework and its Swift bindings
```

Then build `ios/App/App.xcodeproj` in Xcode (or with `xcodebuild`). **`npm run core:ios` comes
first, on a fresh clone and after any change under `core/`:** the app and all three extensions link
the framework it makes, which is git-ignored, so without it the build fails at `import Ilov3uKit`.
It needs the Rust toolchain pinned in `core/rust-toolchain.toml`; see
[core/README.md](core/README.md) and [docs/phase-3.md](docs/phase-3.md).

Sign in with Apple, passkeys and invite links need the domain to vouch for the app: the web build
writes `/.well-known/apple-app-site-association` when `APPLE_TEAM_ID` (the 10-character Apple Team
ID) is set for it, and leaves it out with a warning otherwise. `vercel.json` serves it as JSON and
sends `/pair` to the app's page. See [docs/phase-2d.md](docs/phase-2d.md).

```sh
npm run test:core-ios       # the Swift package's tests (CoreHost, report sealing, the sign-in requests)
npm run test:keychain-ios   # CoreHost against the Simulator's real Keychain (ios/KeychainTests)
npm run ios:flow            # the scripted two-phone run on two Simulators (scripts/ios-flow.mjs)
```

## The Rust core

`core/` is the end-to-end encryption core (MLS groups, item crypto, the on-device store), in Rust,
built into one framework for the iPhone. `npm run core:test` runs its tests, the wasm32 build of
`ilov3u-crypto` and `cargo deny check`. Design: [docs/design/ENCRYPTION.md](docs/design/ENCRYPTION.md).

## Signed web-bundle updates

The iPhone app takes new web code over the air only when the signing Mac has signed the deploy's
manifest (`scripts/sign-app-bundle.mjs`) with the key in `BRAND.updates.publicKey`. Empty, as now:
updates are off. Web code only; native changes need a store build. See `docs/phase-0.md`, phase 0c.

## The leak check

`scripts/check-leaks.mjs` fails a commit, a test run or a build when an identity word or a
third-party name reaches the tree, any commit, or `dist/`. The words live outside the repository
(`$ILOV3U_LEAK_WORDS`, or `~/ilov3u-agent/identity-words.txt`); with no words file it fails closed.
Output names the file, line and label, never the match. Real false positives go in
`scripts/leak-allowlist.json` (`file`, `label`, `reason`).

## Layout

| Path | What |
|---|---|
| `src/` | the web client (React 19, react-router, TanStack Query, motion) |
| `server/` | the API (Hono, mounted at `/api`), drizzle schema and migrations, push, content |
| `shared/` | modules both sides import: brand, signals, duo game rules, stickers, meet countdown, the update signature |
| `api/` | one fetch handler for `/api/*` on a serverless host |
| `public/` | fonts, stickers, placeholder icons |
| `scripts/` | tests, the leak check, the update bundle and signer, and dev tools |
| `mobile/` | the iPhone app's native build gates and the signer's public build inputs |

The brand (name, domain, bundle id, URL scheme, crypto labels) lives in one place:
`shared/brand.js`.

## Environment

`.env.example` lists every variable by name. Development needs only `ILOV3U_ENV`, which
`npm run setup` writes.

## Deploying

[docs/deploy.md](docs/deploy.md): what runs where (Railway, one replica, serves the site and the API;
Supabase; Ably), every production setting by name, and the owner's steps in order.

## Licences

Third-party fonts, stickers and code are listed with their licences in
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
