// src/lib/core.js: the page's one interface over the core (CorePlugin in the app; wasm later).
import assert from "node:assert/strict";
import test from "node:test";
import { CoreError, coreAvailable, createCore, defaultCore } from "../src/lib/core.js";

function fakeBackend(answers = {}) {
  const calls = [];
  const backend = new Proxy(
    {},
    {
      get: (_, method) => async (args) => {
        calls.push([method, args]);
        const answer = answers[method];
        if (answer instanceof Error) throw answer;
        return typeof answer === "function" ? answer(args) : (answer ?? {});
      },
    },
  );
  return { backend, calls };
}

test("calls go to the plugin's methods with named arguments, and answers come back unwrapped", async () => {
  const { backend, calls } = fakeBackend({
    send: { id: "item-1" },
    open: { item: { id: "item-1", state: "open", body: { text: "hi" } } },
    items: { items: [{ id: "item-1" }] },
    safetyCode: { code: "12345 67890" },
    status: { joined: true },
    leave: { closed: true },
  });
  const core = createCore(backend, { request: async () => ({}) });
  await core.connect({ apiBase: "https://ilov3u.love/api", token: "t", deviceId: "d-1" });
  assert.equal(await core.send("note", { text: "hi" }, { visibleAt: new Date(2_000_000_000_000), viewOnce: true }), "item-1");
  assert.deepEqual((await core.open("item-1")).body, { text: "hi" });
  assert.equal((await core.items()).length, 1);
  // A screen's own kinds (phase 4c): `since` as a Date goes in seconds.
  await core.items({ kinds: ["note", "letter"], since: new Date(1_800_000_000_500), limit: 50 });
  await core.items({ kinds: [] });
  assert.equal(await core.safetyCode(), "12345 67890");
  assert.deepEqual(await core.status(), { joined: true, epoch: null, startOverReauth: false });
  assert.deepEqual(await core.leave({ block: true }), { closed: true, epoch: null, startOverReauth: false });
  await core.restore("user-1");
  await core.restoreTyped("user-1");
  // The page never carries a recovery code (QC F7): the typed one goes into the app's own sheet.
  assert.equal(core.restore.length, 1);
  assert.deepEqual(calls, [
    ["configure", { apiBase: "https://ilov3u.love/api", token: "t", deviceId: "d-1" }],
    ["send", { kind: "note", body: { text: "hi" }, viewOnce: true, visibleAt: 2_000_000_000 }],
    ["open", { id: "item-1" }],
    ["items", {}],
    ["items", { kinds: ["note", "letter"], since: 1_800_000_000, limit: 50 }],
    ["items", {}],
    ["safetyCode", {}],
    ["status", {}],
    ["leave", { block: true }],
    ["restore", { accountId: "user-1" }],
    ["restoreTyped", { accountId: "user-1" }],
  ]);
});

test("pairing goes through /invites: only the link travels, and the card opens on the partner's phone", async () => {
  const link = "https://ilov3u.love/pair#c2VjcmV0";
  const id = "c2ddc6b77cb91d50d98dbd17f4b23c1c";
  const card = btoa(JSON.stringify({ name: "a" }));
  const server = [];
  const request = async (path, options = {}) => {
    server.push([options.method ?? "GET", path, options.body ?? null]);
    if (path === `/invites/${id}`) return { card: "U0VBTEVE", offer: "T0ZGRVI=", expiresAt: "2026-12-09T00:00:00.000Z" };
    if (path === "/space") return { space: { id: "s-1" }, pairing: { inviteId: id, reply: "UkVQTFk=" } };
    if (path === "/invites" && options.method === "POST") return { id, expiresAt: "2026-12-09T00:00:00.000Z" };
    return { ok: true };
  };
  const { backend, calls } = fakeBackend({
    invite: { link, inviteId: id, card: "U0VBTEVE", offer: "T0ZGRVI=" },
    inviteIdOf: { inviteId: id },
    openInviteCard: { card },
    acceptInvite: { reply: "UkVQTFk=" },
    finishPairing: { joined: true, epoch: 1 },
  });
  const core = createCore(backend, { request });
  assert.deepEqual(await core.createInvite({ name: "a" }), { link, inviteId: id, expiresAt: "2026-12-09T00:00:00.000Z" });
  const opened = await core.openInvite(link);
  assert.deepEqual(opened.card, { name: "a" });
  await core.acceptInvite(link, opened);
  assert.deepEqual(await core.finishPairing(), { joined: true, epoch: 1, startOverReauth: false });
  assert.deepEqual(server, [
    ["POST", "/invites", { id, card: "U0VBTEVE", offer: "T0ZGRVI=" }],
    ["GET", `/invites/${id}`, null],
    ["POST", `/invites/${id}/accept`, { reply: "UkVQTFk=" }],
    ["GET", "/space", null],
  ]);
  assert.deepEqual(calls.map(([method]) => method), ["invite", "inviteIdOf", "openInviteCard", "acceptInvite", "finishPairing"]);
  assert.deepEqual(calls[0][1], { card: btoa(JSON.stringify({ name: "a" })) });
});

test("linking goes through /devices/link: the QR code shows, the reply and the keys go by the server", async () => {
  const offerId = "0123456789abcdef0123456789abcdef";
  const channel = { reply: null, sealedKeys: null };
  const request = async (path, options = {}) => {
    if (options.method === "PUT" && path.endsWith("/reply")) channel.reply = options.body.reply;
    if (options.method === "PUT" && path.endsWith("/keys")) channel.sealedKeys = options.body.sealedKeys;
    return path === `/devices/link/${offerId}` && !options.method ? { ...channel } : { ok: true };
  };
  const old = createCore(fakeBackend({ linkOffer: { qr: "UVI=" }, linkOfferId: { offerId }, linkSendKeys: { sealed: "S0VZUw==" } }).backend, { request });
  const fresh = createCore(fakeBackend({ linkOfferId: { offerId }, linkAccept: { reply: "UkU=" }, linkFinish: { unlocked: true } }).backend, { request });
  const { qr } = await old.linkOffer();
  assert.equal(await old.linkSendKeys(offerId), false, "no reply yet");
  assert.equal(await fresh.linkFinish(offerId), null, "no keys yet");
  await fresh.linkAccept(qr);
  assert.equal(await old.linkSendKeys(offerId), true);
  assert.deepEqual(await fresh.linkFinish(offerId), { unlocked: true, epoch: null, startOverReauth: false });
});

test("the plugin's rejections become CoreErrors with its code", async () => {
  const failure = Object.assign(new Error("Sign in first"), { code: "locked" });
  const core = createCore(fakeBackend({ sync: failure, open: { item: null } }).backend);
  await assert.rejects(core.sync(), (e) => e instanceof CoreError && e.code === "locked" && e.message === "Sign in first");
  assert.equal(await core.open("missing"), null);
});

test("outside the app (and before the wasm core) the core is unavailable and says so", async () => {
  assert.equal(coreAvailable(), false);
  await assert.rejects(defaultCore().status(), (e) => e instanceof CoreError && e.code === "unavailable");
  assert.equal(defaultCore(), defaultCore());
});

test("notes, letters and the jar: edits with a release time, reactions, opened marks and the jar's draw", async () => {
  const { backend, calls } = fakeBackend({
    react: { id: "r-1" },
    markOpened: { id: "o-1" },
    jarPeek: { peek: JSON.stringify({ noteId: "n-1", fresh: true, revisited: false }) },
    jarSummary: { summary: JSON.stringify({ total: 2, fresh: 1, pulled: 0, daily: null, last: null }) },
    jarPull: { pull: null },
    jarHistory: { history: JSON.stringify({ items: [], next: null }) },
    jarKeep: { pull: JSON.stringify({ id: "p-1", saved: true }) },
    status: { joined: true, startOverReauth: true },
  });
  const core = createCore(backend, { request: async () => ({}) });
  await core.edit("item-1", { text: "again" });
  await core.edit("item-1", { text: "now" }, { visibleAt: 0 });
  await core.edit("item-1", { text: "later" }, { visibleAt: new Date(2_000_000_000_000) });
  assert.equal(await core.react("item-1", "heart"), "r-1");
  await core.react("item-1", null);
  assert.equal(await core.markOpened("item-1"), "o-1");
  assert.deepEqual(await core.jarPeek({ feeling: "sad", energy: 1 }), { noteId: "n-1", fresh: true, revisited: false });
  assert.equal((await core.jarSummary("2026-12-09")).total, 2);
  assert.equal(await core.jarPull({ requestId: "p-2", day: "2026-12-09", prefer: "n-1" }), null, "an empty jar");
  assert.deepEqual(await core.jarHistory({ savedOnly: true }), { items: [], next: null });
  assert.deepEqual(await core.jarKeep("p-1", 1), { id: "p-1", saved: true });
  assert.equal((await core.status()).startOverReauth, true, "a start over the server refused as stale");
  assert.deepEqual(calls.slice(0, 11), [
    ["edit", { id: "item-1", body: { text: "again" } }],
    ["edit", { id: "item-1", body: { text: "now" }, visibleAt: 0 }],
    ["edit", { id: "item-1", body: { text: "later" }, visibleAt: 2_000_000_000 }],
    ["react", { parent: "item-1", reaction: "heart" }],
    ["react", { parent: "item-1" }],
    ["markOpened", { parent: "item-1" }],
    ["jarPeek", { energy: 1, feeling: "sad" }],
    ["jarSummary", { day: "2026-12-09" }],
    ["jarPull", { requestId: "p-2", day: "2026-12-09", energy: 2, prefer: "n-1" }],
    ["jarHistory", { savedOnly: true }],
    ["jarKeep", { pullId: "p-1", saved: true }],
  ]);
});

test("phase 5a: the chat's calls (uploads, paging, hide, read receipts, memories, unread, badge)", async () => {
  const { backend, calls } = fakeBackend({
    mediaUpload: { upload: "u-1", files: [{ role: "full", part: 1 }] },
    send: { id: "c-1" },
    items: { items: [] },
    markRead: { id: "r-1" },
    remember: { id: "m-1" },
    unread: { count: 3 },
    badge: { count: 5 },
  });
  const core = createCore(backend, { request: async () => ({}) });
  assert.deepEqual(await core.upload("stage-1", { mime: "image/webp", width: 800, height: 600, part: 1 }), { upload: "u-1", files: [{ role: "full", part: 1 }] });
  await core.uploadDiscard("u-1");
  assert.equal(await core.send("chat", { type: "image", album: [] }, { uploads: ["u-1"], viewOnce: true }), "c-1");
  await core.items({ kinds: ["chat", "signal"], limit: 50, before: 120 });
  await core.hide("c-9");
  assert.equal(await core.markRead("c-9"), "r-1");
  assert.equal(await core.remember("c-9"), "m-1");
  await core.remember("c-9", false);
  assert.equal(await core.unread(), 3);
  assert.equal(await core.badge("2026-12-09"), 5);
  await core.mediaForget("c-9");
  assert.deepEqual(calls, [
    ["mediaUpload", { stage: "stage-1", mime: "image/webp", part: 1, role: "full", width: 800, height: 600 }],
    ["mediaUploadDiscard", { upload: "u-1" }],
    ["send", { kind: "chat", body: { type: "image", album: [] }, viewOnce: true, uploads: ["u-1"] }],
    ["items", { kinds: ["chat", "signal"], limit: 50, before: 120 }],
    ["hide", { id: "c-9" }],
    ["markRead", { through: "c-9" }],
    ["remember", { parent: "c-9", keep: true }],
    ["remember", { parent: "c-9", keep: false }],
    ["unread", {}],
    ["badge", { day: "2026-12-09" }],
    ["mediaForget", { id: "c-9" }],
  ]);
});

test("phase 5a: one sync at a time for the whole app; a fresh one always starts after it was asked for", async () => {
  let runs = 0;
  let release;
  const { backend } = fakeBackend({
    sync: () => {
      runs += 1;
      return new Promise((resolve) => (release = () => resolve({ joined: true, run: runs })));
    },
  });
  const core = createCore(backend);
  // Three screens ask at once: one sync answers them all.
  const [a, b] = [core.sync(), core.sync()];
  const fresh = core.sync({ fresh: true });
  assert.equal(runs, 1);
  release();
  assert.equal((await a).run, 1);
  assert.equal((await b).run, 1);
  // The fresh ask (a live "sync" heard while the first was running) gets its own, after it.
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(runs, 2);
  release();
  assert.equal((await fresh).run, 2);
  // Just done: an ordinary ask shares it; a fresh one runs again.
  assert.equal((await core.sync()).run, 2);
  assert.equal(runs, 2);
  const again = core.sync({ fresh: true });
  assert.equal(runs, 3);
  release();
  assert.equal((await again).run, 3);
});
