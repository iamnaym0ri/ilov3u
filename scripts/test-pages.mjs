// The website's pages (phase 6c; server/pages.js): /privacy, /terms and /support on ilov3u.love. The
// owner's two documents are kept byte for byte (their sha256 below is the files the owner sent) and
// published by rule: no draft notes, no "(DRAFT)", no sources section, no UK age-check paragraph.
// Every placeholder fills from the server's configuration (LEGAL_* variables at deploy), escaped; a
// production server missing one answers 503 rather than show a placeholder; the pre-deploy check
// asks for all of them. Plain HTML: no script, no outside resource, strict headers.
import "./test-support/test-env.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const { LEGAL_VARIABLES, legalIssues, readEnv } = await import("../server/configuration.js");
const { PLACEHOLDERS, pageResponse, publishedMarkdown, renderPage } = await import("../server/pages.js");
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const sha256 = (path) => createHash("sha256").update(readFileSync(new URL(`../${path}`, import.meta.url))).digest("hex");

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
const configured = (extra = {}, mode = "development") => ({ ...readEnv({ ILOV3U_ENV: mode, NODE_ENV: mode, ...VALUES, ...extra }), isProd: mode === "production" });
const PAGES = ["privacy", "terms", "support"];

test("The owner's two documents are kept byte for byte", () => {
  assert.equal(sha256("server/content/pages/privacy.md"), "c4dac6b49f199d666e7235f354f6c37951e0566907d5a3b8ef941a1d34ce6622");
  assert.equal(sha256("server/content/pages/terms.md"), "8bff56b94b2d9b4a314ad1ea97aab0107c82b057a5841d4908c8502d6b30001c");
});

test("Each page fills every placeholder from the configuration, with none left and no draft material", () => {
  const config = configured();
  assert.deepEqual(Object.keys(config.legal).sort(), Object.keys(LEGAL_VARIABLES).sort());
  assert.deepEqual(legalIssues(config), []);
  for (const name of PAGES) {
    const html = renderPage(name, { config });
    for (const placeholder of [...Object.keys(PLACEHOLDERS), "<age-check provider>", "&lt;app contact", "&lt;Owner", "&lt;postal", "&lt;US state", "&lt;effective", "&lt;age-check"])
      assert.equal(html.includes(placeholder), false, `${name}: ${placeholder}`);
    assert.doesNotMatch(html, /Draft note|Draft status|\(DRAFT\)|Sources checked|set at deploy\]/, name);
    assert.doesNotMatch(html, /<script|<iframe|<object|<embed|https?:\/\/(?!ilov3u\.love)[a-z]/i, `${name}: nothing from outside`);
    // Only the site's own wordmark and favicons (setup 2i), from the site itself.
    const loads = [...html.matchAll(/<(img|link)\b[^>]*\b(?:src|href)="([^"]*)"/gi)].map((m) => m[2]);
    assert.deepEqual(loads.sort(), ["/favicon.ico", "/favicon.svg", "/wordmark.svg"], `${name}: only the site's own pictures`);
    assert.match(html, /<a href="mailto:hello@example\.invalid">hello@example\.invalid<\/a>/, name);
  }
  const privacy = renderPage("privacy", { config });
  for (const v of ["Rowan Example", "1 Test Lane, Springfield, ZZ 00000", "1 January 2027", "35 days"]) assert.ok(privacy.includes(v), v);
  assert.match(privacy, /<h1>ilov3u Privacy Policy<\/h1>/);
  const terms = renderPage("terms", { config });
  for (const v of ["Rowan Example", "Delaware", "+1 555 0100", "1 January 2027"]) assert.ok(terms.includes(v), v);
  // The UK age-check paragraph is the only block dropped for it.
  const owner = read("server/content/pages/privacy.md");
  const dropped = owner.split(/\n{2,}/).filter((block) => block.includes("<age-check provider>"));
  assert.ok(dropped.length >= 1);
  assert.equal(publishedMarkdown(owner).includes("<age-check provider>"), false);
});

test("Help & contact: contact first, then report, block, leave, delete, a copy of your data, and questions", () => {
  const html = renderPage("support", { config: configured() });
  const order = ["Contact", "Report something", "Block your partner", "Leave a space", "Delete your account", "Get a copy of your data", "Questions"].map((h) => html.indexOf(`<h2>${h}</h2>`));
  assert.ok(order.every((at, i) => at > 0 && (i === 0 || at > order[i - 1])), JSON.stringify(order));
  assert.match(html, /<a href="tel:\+15550100">\+1 555 0100<\/a>/);
  assert.match(html, /href="\/privacy"/);
  assert.match(html, /href="\/terms"/);
  assert.match(html, /<title>ilov3u · Help &amp; contact<\/title>/);
});

test("Values are escaped, and the pre-deploy check refuses unset, angle-bracketed or wrong ones", () => {
  const html = renderPage("privacy", { config: configured({ LEGAL_OWNER_NAME: `A & "B"` }) });
  assert.ok(html.includes("A &amp; &quot;B&quot;"));
  assert.equal(legalIssues(readEnv({ ILOV3U_ENV: "development", NODE_ENV: "development" })).length, 7, "all seven when none is set");
  const issues = legalIssues(configured({ LEGAL_OWNER_NAME: "<script>", LEGAL_CONTACT_EMAIL: "not an email" }));
  assert.deepEqual(issues.map((i) => i.split(":")[0]), ["LEGAL_OWNER_NAME", "LEGAL_CONTACT_EMAIL"]);
  // Development shows which one is missing rather than a placeholder.
  const dev = renderPage("privacy", { config: readEnv({ ILOV3U_ENV: "development", NODE_ENV: "development" }) });
  assert.match(dev, /\[LEGAL_CONTACT_EMAIL is set at deploy\]/);
  // The pre-deploy check asks for them; the repo holds no values.
  assert.match(read("scripts/check-production-config.mjs"), /legalIssues\(/);
  for (const v of Object.values(VALUES).filter((v) => v.length > 8)) {
    for (const file of ["server/content/pages/privacy.md", "server/content/pages/terms.md", "server/content/pages/support.md", ".env.example"]) assert.equal(read(file).includes(v), false, `${file}: ${v}`);
  }
});

test("GET /privacy, /terms and /support: 200 with strict headers; 503 in production with a value missing; other paths aren't pages", async () => {
  const config = configured({}, "production");
  for (const name of PAGES) {
    for (const path of [`/${name}`, `/${name}/`]) {
      const response = pageResponse(path, { config });
      assert.equal(response.status, 200, path);
      assert.equal(response.headers.get("content-type"), "text/html; charset=utf-8");
      assert.equal(response.headers.get("x-content-type-options"), "nosniff");
      assert.equal(response.headers.get("referrer-policy"), "no-referrer");
      assert.match(response.headers.get("content-security-policy"), /^default-src 'none'; style-src 'unsafe-inline';/);
      assert.equal(response.headers.get("set-cookie"), null);
      assert.doesNotMatch(await response.text(), /set at deploy/);
    }
  }
  const missing = pageResponse("/privacy", { config: configured({ LEGAL_CONTACT_PHONE: "" }, "production") });
  assert.equal(missing.status, 503);
  assert.match(await missing.text(), /isn’t published yet/);
  for (const other of ["/", "/privacy.md", "/api/privacy", "/support/x", "/PRIVACY"]) assert.equal(pageResponse(other, { config }), null, other);
  // Both servers answer them before the app.
  assert.match(read("scripts/serve-app.mjs"), /pageResponse\(new URL\(c\.req\.url\)\.pathname\)/);
  assert.match(read("scripts/serve.mjs"), /serveApp\(\{ root, production: env\.isProd \}\)/);
  assert.match(read("scripts/core-test-server.mjs"), /request\.method === "GET" \? pageResponse\(pathname\) : null/);
});

test("The app links to them: the terms and privacy at sign-in, Help & contact in Me → account", async () => {
  const signIn = read("src/shared/opening/AppSignIn.jsx");
  assert.match(signIn, /<a href=\{pageUrl\("terms"\)\} target="_blank" rel="noopener noreferrer">\s*Terms of Use\s*<\/a>/);
  assert.match(signIn, /<a href=\{pageUrl\("privacy"\)\} target="_blank" rel="noopener noreferrer">\s*Privacy Policy\s*<\/a>/);
  assert.match(signIn, /\{!full && <LegalLinks \/>\}/);
  const pages = read("src/lib/sitePages.js");
  assert.match(pages, /return `\$\{String\(origin\)\.replace\(\/\\\/\+\$\/, ""\)\}\/\$\{name\}`;/);
  assert.match(pages, /API_ORIGIN \|\|/);
});

test("#281 A6: GET /api/pages says which pages are published; the app links only to those (the E2E sheet's \"how it works\")", async () => {
  const { pagesPublished } = await import("../server/pages.js");
  // In production a page answers 503 until every legal value is set: then it isn't published.
  assert.deepEqual(pagesPublished({ config: configured({ LEGAL_CONTACT_PHONE: "" }, "production") }), { privacy: false, terms: false, support: true });
  assert.deepEqual(pagesPublished({ config: configured({}, "production") }), { privacy: true, terms: true, support: true });
  assert.deepEqual(pagesPublished({ config: configured() }), { privacy: true, terms: true, support: true });
  // The same rule as the page itself.
  assert.equal(pageResponse("/privacy", { config: configured({ LEGAL_CONTACT_PHONE: "" }, "production") }).status, 503);
  // The route, outside the session check, cached for five minutes.
  assert.match(read("server/app.js"), /app\.get\("\/pages", \(c\) => \{\s*c\.header\("Cache-Control", "public, max-age=300"\);\s*return c\.json\(\{ published: pagesPublished\(\) \}\);/);
  // The app: nothing counts as published until the server says so; the sheet's link only then.
  const site = read("src/lib/sitePages.js");
  assert.match(site, /queryFn: \(\) => api\("\/pages"\)/);
  assert.match(site, /privacy: published\.privacy === true/);
  assert.match(read("src/world/chat/e2e.jsx"), /\{pages\.privacy && \(\s*<a href=\{`\$\{BRAND\.siteUrl\}\/privacy#2`\}/);
});

test("#276: /privacy#2 lands on section 2, \"What we can't see\" (each numbered section is its number's anchor)", () => {
  const html = renderPage("privacy", { config: configured() });
  assert.match(html, /<h2 id="2">2\. What we can(?:'|&#39;|’)t see<\/h2>/);
  for (const n of [1, 3, 4]) assert.match(html, new RegExp(`<h2 id="${n}">${n}\\. `));
  // Unnumbered headings get no id.
  assert.match(html, /<h2>The short version<\/h2>/);
});
