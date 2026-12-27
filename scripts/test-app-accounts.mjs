// Phase 2d, the app's side of accounts: invite links (src/lib/pairLink.js), the on-device zip
// (src/lib/zip.js), the apple-app-site-association file (shared/appSiteAssociation.js), and the
// session's refresh and end reasons (src/lib/api.js), plus what a release build must leave out.
import assert from "node:assert/strict";
import { test } from "node:test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dropInviteLink, heldInviteLink, holdInviteLink, inviteLinkOf, onInviteLink, timeLeft } from "../src/lib/pairLink.js";
import { crc32, makeZip, toBase64 } from "../src/lib/zip.js";
import { APP_SITE_ASSOCIATION_PATH, appSiteAssociation, isTeamId } from "../shared/appSiteAssociation.js";

const SECRET = "AAECAwQFBgcICQoLDA0ODw"; // 16 bytes, base64url, as the core writes it

test("invite links: the website's and the app's own form become one canonical link; anything else isn't one", () => {
  const canonical = `https://ilov3u.love/pair#${SECRET}`;
  assert.equal(inviteLinkOf(canonical), canonical);
  assert.equal(inviteLinkOf(`  ${canonical}\n`), canonical, "pasted with spaces");
  assert.equal(inviteLinkOf(`ilov3u://pair#${SECRET}`), canonical);
  assert.equal(inviteLinkOf(`https://ilov3u.love/pair?x=1#${SECRET}`), canonical, "a query is dropped, never kept");
  for (const bad of [
    `https://evil.example/pair#${SECRET}`,
    `https://ilov3u.love.evil.example/pair#${SECRET}`,
    `http://ilov3u.love/pair#${SECRET}`,
    `https://ilov3u.love/world#${SECRET}`,
    `https://ilov3u.love/pair`,
    `https://ilov3u.love/pair#short`,
    `https://ilov3u.love/pair#${SECRET}<script>`,
    `ilov3u://open/world#${SECRET}`,
    "not a link",
    "",
    null,
  ])
    assert.equal(inviteLinkOf(bad), null, String(bad));
});

test("an opened link is held in memory until it's used or dropped", () => {
  const seen = [];
  const stop = onInviteLink((link) => seen.push(link));
  assert.equal(holdInviteLink("https://evil.example/pair#nope"), false);
  assert.equal(heldInviteLink(), null);
  assert.equal(holdInviteLink(`ilov3u://pair#${SECRET}`), true);
  assert.equal(heldInviteLink(), `https://ilov3u.love/pair#${SECRET}`);
  dropInviteLink();
  assert.equal(heldInviteLink(), null);
  stop();
  assert.deepEqual(seen, [`https://ilov3u.love/pair#${SECRET}`, null]);
});

test("the invite countdown reads in hours and minutes, and says when it's over", () => {
  const now = Date.parse("2026-12-08T10:00:00Z");
  assert.equal(timeLeft("2026-12-09T10:00:00Z", now), "24 h");
  assert.equal(timeLeft("2026-12-09T09:59:30Z", now), "24 h", "rounded up to the minute");
  assert.equal(timeLeft("2026-12-08T13:25:00Z", now), "3 h 25 min");
  assert.equal(timeLeft("2026-12-08T10:04:00Z", now), "4 min");
  assert.equal(timeLeft("2026-12-08T10:00:00Z", now), "expired");
  assert.equal(timeLeft("not a date", now), "expired");
});

test("the zip: CRC-32 matches the standard check value, and unzip reads every file back", () => {
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
  const dir = mkdtempSync(join(tmpdir(), "ilov3u-zip-"));
  try {
    const photo = Uint8Array.from({ length: 70_000 }, (_, i) => (i * 31) % 256);
    const zip = makeZip(
      [
        { name: "README.txt", data: "hello ♡\n" },
        { name: "items/note-1.json", data: JSON.stringify({ text: "été" }) },
        { name: "../../escape.txt", data: "kept inside" },
        { name: "items/note-1.json", data: "a second file with the same name" },
        { name: "media/photo.bin", data: photo },
      ],
      { date: new Date(2026, 11, 8, 12, 30, 10) },
    );
    const file = join(dir, "out.zip");
    writeFileSync(file, zip);
    execFileSync("unzip", ["-tq", file]);
    const list = execFileSync("unzip", ["-Z1", file], { encoding: "utf8" }).trim().split("\n");
    assert.deepEqual(list, ["README.txt", "items/note-1.json", "escape.txt", "items/note-1-2.json", "media/photo.bin"]);
    assert.equal(execFileSync("unzip", ["-p", file, "README.txt"], { encoding: "utf8" }), "hello ♡\n");
    assert.deepEqual(JSON.parse(execFileSync("unzip", ["-p", file, "items/note-1.json"], { encoding: "utf8" })), { text: "été" });
    assert.deepEqual(new Uint8Array(execFileSync("unzip", ["-p", file, "media/photo.bin"])), photo);
    assert.equal(Buffer.from(toBase64(zip), "base64").equals(Buffer.from(zip)), true);
    assert.equal(makeZip([]).length, 22, "an empty zip is just the end record");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("apple-app-site-association: passkeys and /pair links for the Team ID's app, and nothing without a real Team ID", () => {
  assert.equal(isTeamId("ABCDE12345"), true);
  for (const bad of ["", "abcde12345", "ABCDE1234", "ABCDE123456", undefined, null]) assert.equal(isTeamId(bad), false, String(bad));
  assert.throws(() => appSiteAssociation(""), /APPLE_TEAM_ID/);
  const file = appSiteAssociation("ABCDE12345");
  assert.deepEqual(file.webcredentials, { apps: ["ABCDE12345.love.ilov3u.app"] });
  assert.deepEqual(file.applinks.details, [{ appIDs: ["ABCDE12345.love.ilov3u.app"], components: [{ "/": "/pair", comment: "pairing invites" }] }]);
  assert.equal(APP_SITE_ASSOCIATION_PATH, ".well-known/apple-app-site-association");
  const vercel = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  assert.ok(vercel.headers.some((rule) => rule.source === "/.well-known/apple-app-site-association" && rule.headers.some((h) => h.key === "Content-Type" && h.value === "application/json")));
  assert.ok(vercel.rewrites.some((rule) => rule.source === "/pair" && rule.destination === "/index.html"));
});

// src/lib/api.js under node: import.meta.env and the relative imports filled in, fetch faked.
async function loadApi() {
  const source = readFileSync(new URL("../src/lib/api.js", import.meta.url), "utf8")
    .replace(/import\.meta\.env\.VITE_API_ORIGIN/g, JSON.stringify("http://api.test"))
    .replace('"@capacitor/core"', JSON.stringify(import.meta.resolve("@capacitor/core")))
    .replace('"../../shared/brand.js"', JSON.stringify(new URL("../shared/brand.js", import.meta.url).href))
    .replace('"./media.js"', JSON.stringify(new URL("../src/lib/media.js", import.meta.url).href))
    .replace('"./core.js"', JSON.stringify(new URL("../src/lib/core.js", import.meta.url).href))
    .replace('"./keptSession.js"', JSON.stringify(new URL("../src/lib/keptSession.js", import.meta.url).href));
  return import(`data:text/javascript;base64,${Buffer.from(`${source}\n// ${Math.random()}`).toString("base64")}`);
}

function fakeServer(handler) {
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    const path = new URL(url).pathname.replace(/^\/api/, "");
    const call = { path, method: init.method ?? "GET", auth: init.headers?.Authorization ?? null, body: init.body ? JSON.parse(init.body) : null };
    calls.push(call);
    const [status, body] = await handler(call, calls);
    return { ok: status >= 200 && status < 300, status, json: async () => body };
  };
  return calls;
}

test("the session: a 401 refreshes once (one refresh for many requests), then the request goes again", async () => {
  const api = await loadApi();
  await api.setSessionTokens({ accessToken: "old", refreshToken: "r1", deviceId: "d1", userId: "u1" });
  let refreshes = 0;
  const calls = fakeServer(async (call) => {
    if (call.path === "/auth/refresh") {
      refreshes += 1;
      await new Promise((resolve) => setTimeout(resolve, 20));
      return [200, { accessToken: "new", refreshToken: "r2", accessExpiresAt: new Date(Date.now() + 60_000).toISOString() }];
    }
    return call.auth === "Bearer new" ? [200, { ok: call.path }] : [401, { error: "signed_out" }];
  });
  const answers = await Promise.all([api.api("/a"), api.api("/b"), api.api("/c")]);
  assert.deepEqual(answers, [{ ok: "/a" }, { ok: "/b" }, { ok: "/c" }]);
  assert.equal(refreshes, 1, "one refresh for all three");
  assert.equal(calls.find((c) => c.path === "/auth/refresh").body.refreshToken, "r1");
  assert.equal(api.sessionTokens().refreshToken, "r2");
  assert.equal(api.sessionDevice(), "d1", "the device is kept across refreshes");
  assert.equal(api.accessExpiring(120_000), true, "a minute left is within two");
  assert.equal(api.accessExpiring(30_000), false);
});

test("the session: a refused refresh ends it, and says why (revoked wipes; expired keeps, a reused token with it)", async () => {
  for (const [answer, reason] of [
    [{ error: "signed_out", revoked: true }, "revoked"],
    [{ error: "signed_out", expired: true, reuse: true }, "expired"],
    [{ error: "signed_out", expired: true }, "expired"],
  ]) {
    const api = await loadApi();
    await api.setSessionTokens({ accessToken: "a", refreshToken: "r", deviceId: "d", userId: "u" });
    const ended = [];
    api.onSessionTokens((tokens, why) => ended.push([tokens, why]));
    const calls = fakeServer(async (call) => (call.path === "/auth/refresh" ? [401, answer] : [401, { error: "signed_out", message: "Signed out." }]));
    await assert.rejects(api.api("/me/anything"), (error) => error.status === 401 && error.code === "signed_out");
    assert.equal(calls.filter((c) => c.path === "/auth/refresh").length, 1, "one try, no loop");
    assert.equal(calls.filter((c) => c.path === "/me/anything").length, 1, "not sent again after a refused refresh");
    assert.equal(api.sessionTokens(), null);
    assert.equal(api.sessionEndReason(), reason, JSON.stringify(answer));
    assert.deepEqual(ended, [[null, reason]]);
  }
});

test("559: a refresh's tokens are in the Keychain before anything uses them, and a sign-out meanwhile wins", async () => {
  const source = readFileSync(new URL("../src/lib/api.js", import.meta.url), "utf8");
  const answered = source.slice(source.indexOf("if (response.ok) {"), source.indexOf('else if (refusal === "paused")'));
  assert.match(answered, /persist\(next, [^\n]+\);\s*await writing;[\s\S]*setSessionTokens\(data\);/);
  const api = await loadApi();
  await api.setSessionTokens({ accessToken: "a", refreshToken: "r", deviceId: "d", userId: "u" });
  fakeServer(async () => {
    api.setSessionTokens(null, { reason: "signout" });
    return [200, { accessToken: "b", refreshToken: "r2" }];
  });
  assert.equal(await api.refresh(), false);
  assert.equal(api.sessionTokens(), null);
});

test("the session: a request that fails again after a refresh isn't retried forever, and auth routes never refresh", async () => {
  const api = await loadApi();
  await api.setSessionTokens({ accessToken: "a", refreshToken: "r", deviceId: "d", userId: "u" });
  const calls = fakeServer(async (call) => (call.path === "/auth/refresh" ? [200, { accessToken: "b", refreshToken: "r2" }] : [401, { error: "signed_out" }]));
  await assert.rejects(api.api("/x"), (error) => error.status === 401);
  assert.deepEqual(
    calls.map((c) => c.path),
    ["/x", "/auth/refresh", "/x"],
  );
  calls.length = 0;
  await assert.rejects(api.api("/auth/signout", { method: "POST", body: {} }), (error) => error.status === 401);
  assert.deepEqual(
    calls.map((c) => c.path),
    ["/auth/signout"],
  );
  // Signing out on purpose has no reason to explain.
  await api.setSessionTokens(null);
  assert.equal(api.sessionEndReason(), null);
});

test("#359 (the lists/113 run): while paused, the site's pages are read at once and without the session; everything else still asks first", async () => {
  const api = await loadApi();
  await api.setSessionTokens({ accessToken: "a", refreshToken: "r", deviceId: "d", userId: "u" });
  const calls = fakeServer(async (call) => {
    if (call.path === "/auth/refresh") return [403, { error: "account_suspended", suspended: true, message: "paused words" }];
    if (call.path === "/pages") return [200, { published: { privacy: true, terms: true, support: true } }];
    if (call.path === "/pages/support/text") return [200, { name: "support", text: "# Help & contact" }];
    // A suspended account's access is refused; the refresh then says why.
    return [401, { error: "signed_out" }];
  });
  // The first request finds the pause (the refresh answers it) and doesn't go.
  await assert.rejects(api.api("/space"), (error) => error.status === 401);
  assert.ok(api.sessionPaused(), "paused");
  assert.equal(api.sessionTokens()?.refreshToken, "r", "the token stays");
  calls.length = 0;
  // Which pages are published, and the help page the pause's words name: straight to the server.
  assert.deepEqual(await api.api("/pages"), { published: { privacy: true, terms: true, support: true } });
  assert.equal((await api.api("/pages/support/text")).name, "support");
  assert.deepEqual(calls.map((c) => [c.path, c.auth]), [["/pages", null], ["/pages/support/text", null]], "no refresh first, and no session on them");
  // Anything else still waits for the pause to lift (and asks the server no more than every few minutes).
  calls.length = 0;
  await assert.rejects(api.api("/me"), (error) => error.status === 401 && error.body?.paused === true);
  assert.deepEqual(calls.map((c) => c.path).filter((p) => p !== "/auth/refresh"), [], "never sent while paused");
  // Only those two addresses are public.
  for (const path of ["/pages", "/pages/privacy/text", "/pages/terms/text", "/pages/support/text"]) assert.equal(api.isPublicPath(path), true, path);
  for (const path of ["/pages/other/text", "/pagesx", "/pages/support/text/x", "/me", "/space/pages", "/auth/refresh"]) assert.equal(api.isPublicPath(path), false, path);
});

test("release builds leave the development sign-in out, and the app never keeps an invite's secret", () => {
  const signIn = readFileSync(new URL("../src/shared/opening/AppSignIn.jsx", import.meta.url), "utf8");
  assert.match(signIn, /const dev = import\.meta\.env\.DEV;/, "the dev buttons hang off import.meta.env.DEV (false in a release build)");
  const auth = readFileSync(new URL("../src/lib/auth.js", import.meta.url), "utf8");
  assert.match(auth, /method === "dev" && import\.meta\.env\.DEV/, "the dev deletion proof too");
  const pairLink = readFileSync(new URL("../src/lib/pairLink.js", import.meta.url), "utf8");
  assert.doesNotMatch(pairLink, /localStorage|sessionStorage|localStore|indexedDB|api\(/, "held in memory only, never sent");
});
