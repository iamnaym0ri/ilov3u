// GIFs from KLIPY in direct mode (phase 6c; server/routes/klipy.js, src/lib/gifs.js,
// src/world/chat/GifPicker.jsx). The phone searches KLIPY itself with the app's key, so the old search
// route (POST /api/me/gifs, which asked GIPHY for the phone) is gone: 404. GET /api/me/klipy hands a
// signed-in phone the key and whether private mode is on (GIF_PRIVATE_MODE, off by default), and in
// production never the development fixture. The phone asks KLIPY's pg-13 level, never sends a
// customer_id, and keeps only GIFs on KLIPY's media host; the picker says "Search KLIPY" and that
// KLIPY sees the device's network address. Through the real API in production mode, PGlite, no network.
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { testDb } from "./test-support/db.mjs";
import { bearer } from "./test-support/session.mjs";

for (const name of ["DATABASE_URL", "kData_DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "KLIPY_APP_KEY", "GIF_PRIVATE_MODE"])
  process.env[name] = "";
process.env.NODE_ENV = "production";
process.env.ILOV3U_ENV = "production";
// Production refuses to start without these (QC6 F2); a test that sets one itself keeps its own.
for (const [name, value] of Object.entries(productionBootVars())) if (!process.env[name]) process.env[name] = value;
process.env.SUB_HASH_SECRET = randomBytes(32).toString("base64url");
// Production needs a database address to start (server/env.js); never connected: testDb() hands the server its own.
process.env.DATABASE_URL = "postgresql://test:test@db.example.invalid/ilov3u";
process.env.VERCEL_ENV = "production";
process.env.SITE_URL = "https://ilov3u.love";
process.env.SESSION_SECRET = randomBytes(32).toString("base64url");
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};

const { client } = await testDb();
const handlers = await import("../api/index.js");
const gifs = await import("../src/lib/gifs.js");

function request(route, { method = "GET", auth, body } = {}) {
  const original = new URL(`/api/${route}`, "https://ilov3u.love");
  const rewritten = new URL("/api", original);
  rewritten.searchParams.set("__route", original.pathname.slice(5));
  for (const [key, value] of original.searchParams) rewritten.searchParams.set(key, value);
  return handlers[method](
    new Request(rewritten, {
      method,
      headers: { "x-ilov3u": "1", ...(auth ? { authorization: auth } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  );
}

/** A KLIPY item as its API answers (the md size for messages, sm for previews). */
const klipyItem = (slug, host = "https://static.klipy.com") => ({
  id: 1,
  slug,
  title: "cat waves",
  type: "gif",
  file: {
    md: {
      mp4: { url: `${host}/ii/abc/12/34/${slug}.mp4`, width: 480, height: 270, size: 90_000 },
      gif: { url: `${host}/ii/abc/12/34/${slug}.gif`, width: 480, height: 270, size: 900_000 },
      jpg: { url: `${host}/ii/abc/12/34/${slug}.jpg`, width: 480, height: 270, size: 20_000 },
    },
    sm: { webp: { url: `${host}/ii/abc/12/34/${slug}-sm.webp`, width: 200, height: 113, size: 30_000 } },
  },
});

try {
  const her = await bearer("partnerA");

  await test("POST /api/me/gifs is gone (404), and so is its GET", async () => {
    process.env.KLIPY_APP_KEY = "test-klipy-key";
    try {
      assert.equal((await request("me/gifs", { method: "POST", auth: her, body: { q: "cat" } })).status, 404);
      assert.equal((await request("me/gifs", { method: "POST", auth: her, body: {} })).status, 404);
      assert.equal((await request("me/gifs?q=cat", { auth: her })).status, 404);
    } finally {
      process.env.KLIPY_APP_KEY = "";
    }
    const me = await readFile(new URL("../server/routes/me.js", import.meta.url), "utf8");
    assert.doesNotMatch(me, /gifRoutes|routes\/gifs|"\/gifs"/);
  });

  await test("GET /api/me/klipy: not set up without a key (never the fixture in production); the key and private mode once set", async () => {
    const none = await request("me/klipy", { auth: her });
    assert.equal(none.status, 503);
    assert.equal((await none.json()).fixture, undefined);
    assert.equal((await request("me/klipy/fixture", { method: "POST", auth: her, body: {} })).status, 404, "no fixture in production");
    assert.equal((await request("me/klipy")).status, 401, "signed in only");
    process.env.KLIPY_APP_KEY = "test-klipy-key";
    try {
      const set = await request("me/klipy", { auth: her });
      assert.equal(set.status, 200);
      assert.equal(set.headers.get("cache-control"), "private, no-store");
      assert.deepEqual(await set.json(), { key: "test-klipy-key", privateMode: false });
      process.env.GIF_PRIVATE_MODE = "1";
      assert.deepEqual(await (await request("me/klipy", { auth: her })).json(), { key: "test-klipy-key", privateMode: true });
    } finally {
      process.env.KLIPY_APP_KEY = "";
      process.env.GIF_PRIVATE_MODE = "";
    }
  });

  await test("The phone asks KLIPY's pg-13 level with the app's key, never a customer_id", () => {
    const search = new URL(gifs.klipyUrl("k3y", { q: "miss you", page: 2 }));
    assert.equal(search.origin + search.pathname, "https://api.klipy.com/api/v1/k3y/gifs/search");
    assert.deepEqual(Object.fromEntries(search.searchParams), { page: "2", per_page: "24", content_filter: "low", rating: "pg-13", q: "miss you" });
    const trending = new URL(gifs.klipyUrl("k3y"));
    assert.equal(trending.pathname, "/api/v1/k3y/gifs/trending");
    assert.equal(trending.searchParams.has("q"), false);
    for (const url of [search, trending]) assert.equal(url.searchParams.has("customer_id"), false);
    const source = gifs.searchGifs.toString() + gifs.klipyUrl.toString();
    assert.doesNotMatch(source, /customer_id|setItem|console\./);
  });

  await test("A search goes from the phone to KLIPY (natively) and keeps only GIFs on KLIPY's media host", async () => {
    const asked = [];
    const http = {
      get: async ({ url, responseType }) => {
        asked.push([url, responseType]);
        return { status: 200, data: { result: true, data: { data: [klipyItem("cat-waves-1"), klipyItem("elsewhere", "https://evil.example"), { ...klipyItem("sticker"), type: "sticker" }], current_page: 1, per_page: 24, has_next: true } } };
      },
    };
    const page = await gifs.searchGifs({ q: "cat" }, { config: { key: "k3y", privateMode: false }, native: true, http, api: () => assert.fail("our server is never asked") });
    assert.equal(asked.length, 1);
    assert.match(asked[0][0], /^https:\/\/api\.klipy\.com\/api\/v1\/k3y\/gifs\/search\?/);
    assert.equal(page.next, 2);
    assert.deepEqual(page.gifs, [
      {
        id: "cat-waves-1",
        slug: "cat-waves-1",
        title: "cat waves",
        url: "https://static.klipy.com/ii/abc/12/34/cat-waves-1.mp4",
        mime: "video/mp4",
        still: "https://static.klipy.com/ii/abc/12/34/cat-waves-1.jpg",
        width: 480,
        height: 270,
        preview: { url: "https://static.klipy.com/ii/abc/12/34/cat-waves-1-sm.webp", width: 200, height: 113 },
      },
    ]);
    // The message's media: the slug and the KLIPY address; private mode marks it to be sealed.
    assert.deepEqual(gifs.gifMedia(page.gifs[0]), { slug: "cat-waves-1", url: page.gifs[0].url, mime: "video/mp4", still: page.gifs[0].still, width: 480, height: 270, alt: "cat waves" });
    assert.equal(gifs.gifMedia(page.gifs[0], { privateMode: true }).sealed, true);
    // A fixture answer is refused when this app talks to the production site; without a key, not set up.
    await assert.rejects(gifs.searchGifs({}, { config: { fixture: true }, production: true, api: () => assert.fail() }), (e) => e.status === 503);
    await assert.rejects(gifs.searchGifs({}, { config: {}, api: () => assert.fail() }), (e) => e.status === 503);
    assert.equal(gifs.talksToProduction("https://ilov3u.love", "https://ilov3u.love"), true);
    assert.equal(gifs.talksToProduction("http://127.0.0.1:8787", "https://ilov3u.love"), false);
    // A fixture's data: images are only taken from the fixture.
    const drawn = { ...klipyItem("dev-hug-01"), file: { md: { gif: { url: "data:image/gif;base64,R0lGODlhAQABAAAAACw=", width: 64, height: 48 } } } };
    assert.equal(gifs.klipyShape(drawn), null);
    assert.equal(gifs.klipyShape(drawn, { fixture: true }).url, "data:image/gif;base64,R0lGODlhAQABAAAAACw=");
  });

  await test("The picker says Search KLIPY, that KLIPY sees the device's network address, and Powered by KLIPY", async () => {
    const picker = await readFile(new URL("../src/world/chat/GifPicker.jsx", import.meta.url), "utf8");
    assert.match(picker, /export const KLIPY_NOTICE = "GIFs come from KLIPY, which sees your device’s network address";/);
    assert.match(picker, /export const KLIPY_PLACEHOLDER = "Search KLIPY";/);
    assert.match(picker, /placeholder=\{KLIPY_PLACEHOLDER\}/);
    assert.match(picker, /<p className="gif-notice">\{KLIPY_NOTICE\}<\/p>/);
    assert.match(picker, /Powered by KLIPY/);
    assert.doesNotMatch(picker, /GIPHY|me\/gifs/);
    const credits = await readFile(new URL("../src/shared/WorldPrimitives.jsx", import.meta.url), "utf8");
    assert.match(credits, /Powered by KLIPY/);
    assert.doesNotMatch(credits, /GIPHY/);
  });
} finally {
  await client.close();
}
