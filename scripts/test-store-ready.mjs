// The App Store release can't go out early (lists/104, owner seq 320; docs/LAUNCH-CHECKLIST.md):
// scripts/check-store-ready.mjs stops unless /privacy, /terms and /support answer 200 and the app's
// own pages (GET /api/pages/:name/text) load the same version as the website's. Here with a fake
// network, and the server's two halves: the text route and the page's version mark agree.
import "./test-support/test-env.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";

const { STORE_PAGES, pageVersion, storeReadyProblems } = await import("./check-store-ready.mjs");
const { readEnv } = await import("../server/configuration.js");
const { pageResponse, pageText, renderPage } = await import("../server/pages.js");

// Made-up values (none of them the owner's).
const VALUES = {
  LEGAL_OWNER_NAME: "Rowan Example",
  LEGAL_POSTAL_ADDRESS: "1 Test Lane, Springfield, ZZ 00000",
  LEGAL_CONTACT_EMAIL: "hello@example.invalid",
  LEGAL_CONTACT_PHONE: "+1 555 0100",
  LEGAL_US_STATE: "Delaware",
  LEGAL_EFFECTIVE_DATE: "1 January 2027",
  LEGAL_BACKUP_RETENTION: "35 days",
};
const production = (extra = {}) => readEnv({ ILOV3U_ENV: "production", NODE_ENV: "production", ...VALUES, ...extra });

/** A fake ilov3u.love: each path's answer, from the server's own pages unless `override` says. */
function site(config, override = {}) {
  const calls = [];
  const fetchImpl = async (url) => {
    const path = new URL(url).pathname;
    calls.push(path);
    if (Object.hasOwn(override, path)) {
      const o = override[path];
      if (o instanceof Error) throw o;
      return new Response(o.body ?? "", { status: o.status });
    }
    const page = pageResponse(path, { config });
    if (page) return page;
    const text = /^\/api\/pages\/(\w+)\/text$/.exec(path);
    if (text) return Response.json(pageText(text[1], { config }));
    return new Response("", { status: 404 });
  };
  return { fetchImpl, calls };
}

test("ready only when all three pages answer 200 and the app's texts carry the website's versions", async () => {
  const config = production();
  const { fetchImpl, calls } = site(config);
  assert.deepEqual(await storeReadyProblems({ fetchImpl }), []);
  assert.deepEqual(calls, STORE_PAGES.flatMap((name) => [`/${name}`, `/api/pages/${name}/text`]), "read-only: three pages and three texts");
});

test("a LEGAL_* value unset: the pages answer 503 and the release waits", async () => {
  const { fetchImpl } = site(production({ LEGAL_US_STATE: "" }));
  const problems = await storeReadyProblems({ fetchImpl });
  // /support too: its contact lines are filled from the same values (server/pages.js pageResponse).
  assert.deepEqual(problems, STORE_PAGES.map((name) => `/${name} answered 503, not 200 (a LEGAL_* value is unset: docs/deploy.md)`));
});

test("the app's page on another version, missing, or the network down: the release waits", async () => {
  const config = production();
  let problems = await storeReadyProblems({ fetchImpl: site(config, { "/api/pages/terms/text": { status: 200, body: JSON.stringify({ text: "older words", version: "0123456789abcdef" }) } }).fetchImpl });
  assert.deepEqual(problems, [`the app's terms page is version 0123456789abcdef, the website's ${pageText("terms", { config }).version}`]);
  problems = await storeReadyProblems({ fetchImpl: site(config, { "/api/pages/support/text": { status: 404 } }).fetchImpl });
  assert.deepEqual(problems, ["the app's support page (/api/pages/support/text) answered 404, not 200 with its text"]);
  problems = await storeReadyProblems({ fetchImpl: site(config, { "/privacy": new Error("getaddrinfo ENOTFOUND") }).fetchImpl });
  assert.deepEqual(problems, ["/privacy answered getaddrinfo ENOTFOUND, not 200"]);
  problems = await storeReadyProblems({ fetchImpl: site(config, { "/support": { status: 200, body: "<!doctype html><p>a page without its mark</p>" } }).fetchImpl });
  assert.deepEqual(problems, ["/support carries no page version"]);
});

test("the server: each page's HTML carries its text's version, and the text has no HTML and no placeholder", () => {
  const config = production();
  for (const name of STORE_PAGES) {
    const page = pageText(name, { config });
    assert.match(page.version, /^[0-9a-f]{16}$/);
    assert.equal(pageVersion(renderPage(name, { config })), page.version, name);
    assert.doesNotMatch(page.text, /<(Owner legal name|postal address|app contact email|app contact phone|US state|effective date|backup retention period)>/, `${name}: every placeholder filled`);
    assert.doesNotMatch(page.text, /<\/?(a|p|h\d|strong|em|ul|ol|li|table|br)\b/i, `${name}: text, never HTML`);
  }
  assert.ok(pageText("terms", { config }).text.includes("Delaware"), "the value written in as plain words");
  assert.notEqual(pageText("terms", { config }).version, pageText("terms", { config: production({ LEGAL_US_STATE: "Oregon" }) }).version, "a changed value is a new version");
  assert.equal(pageText("constructor", { config }), null);
});
