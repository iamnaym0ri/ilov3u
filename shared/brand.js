// The brand in one place: name, domain, ids and the labels that bind data to this app.
// Everything else imports from here. The iOS project (ios/) carries the same ids; the guard test
// (scripts/test-ios-guard.mjs) checks that the two agree.

const DOMAIN = "ilov3u.love";
const SITE_URL = `https://${DOMAIN}`;

export const BRAND = Object.freeze({
  name: "ilov3u",
  domain: DOMAIN,
  siteUrl: SITE_URL,
  // Apple ids: the app, its app group (shared with the three extensions) and the URL scheme.
  bundleId: "love.ilov3u.app",
  appGroup: "group.love.ilov3u.app",
  urlScheme: "ilov3u",
  appStoreUrl: "", // the App Store page, at launch: the invite's web page gets its button
  // Keychain entries are all under `love.ilov3u.app.*`. This one holds the app's session
  // (src/lib/native.js); the native side keeps `.open`. (The passphrase keyring's `.chat-identity`
  // and `.chat-keys` are gone since phase 5a: ChatPlugin.swift removes them once.)
  keychainServer: "love.ilov3u.app.session",
  // Signed over-the-air updates of the app's web code (src/lib/appUpdates.js, docs/phase-0.md).
  // `publicKey` is the one config value that turns them on: the public half of the signing key
  // (SPKI, base64), printed by `node scripts/sign-app-bundle.mjs --init-key`. Empty: no update is
  // ever taken, and the server keeps no signature. Pinned in setup 2a: the signing iMac's key (id
  // 00479dbb894c5271; the private half stays in its ~/.ilov3u-signing/). The server still answers
  // 404 for updates until APP_UPDATES=1 (docs/deploy.md step 3).
  updates: Object.freeze({
    manifestUrl: `${SITE_URL}/app-bundle/latest.json`,
    signatureUrl: `${SITE_URL}/api/app-bundle/signature`,
    publicKey: "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEvdnehmt8qPYmKREI/dses/0j+BMK3ICMVkqNB3L0RWsPM+CwSl+5+MxOBnRSUYLglRSMsvTQSNBDaZ0tszdZVw==",
  }),
  // Reports (phase 6d, QC6 F5): the moderation public key (X25519, base64url, 43 characters) that
  // `node scripts/moderation/keygen.mjs` prints. The app seals a report only to this key, so a
  // server (or a changed setting) can't hand out a key of its own and read reports. The production
  // server's MODERATION_PUBLIC_KEY must be the same, or it won't start. Empty: a production build
  // says reporting isn't available yet (docs/deploy.md: the keygen comes before the first archive).
  // Pinned in setup 2b: the owner's key (the private half stays with the owner, off this repository);
  // Railway's MODERATION_PUBLIC_KEY is the same.
  moderation: Object.freeze({
    publicKey: "ySyYA5G3sAi3VHAx3VU1QuPJJrggNE6pAeL-tFp5ows",
  }),
});


/** A deep link into the app: `ilov3u://open/world/chat`. */
export const deepLink = (path) => `${BRAND.urlScheme}://open${path}`;
