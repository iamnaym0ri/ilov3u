// The website's pages (phase 6c; server/pages.js): /privacy, /terms and /support on ilov3u.love. The
// owner's two documents are kept byte for byte (their sha256 below is the files the owner sent) and
// published by rule: no draft notes, no "(DRAFT)", no sources section, no UK age-check paragraph.
// Every placeholder fills from the server's configuration (LEGAL_* variables at deploy), escaped; a
// production server missing one answers 503 rather than show a placeholder; the pre-deploy check
// asks for all of them. Plain HTML: no script, no outside resource, strict headers.
import { LEGAL_LINKS } from "../shared/legalLinks.js";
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

test("The owner's three documents are kept byte for byte", () => {
  // #344 A: the final texts (ilov3u-legal-v4.zip: privacy-policy.md as privacy.md, terms.md, and
  // support.md, now the one true help text). Privacy, section 9: what Ably carries (request 474); Distance: the weather (request 548).
  // Round 7 (29 Dec 2026, build 30): the widgets, holding a notification, the thumb kiss, the daily question, the pet.
  // Round 15 (2 Jan 2027): how many question cards are played, calling the pet on the other phone.
  assert.equal(sha256("server/content/pages/privacy.md"), "75400c4d2262cb23db822937edf5a75461bf5360b33de7234ce56d589b7c24bf");
  assert.equal(sha256("server/content/pages/terms.md"), "ff4e47d0572af4c65b3e5530520aa7b27b83bee09854954256ac70a25b0fe9e7");
  assert.equal(sha256("server/content/pages/support.md"), "57792866ac53a6f78c1bebc3862b90a7f722bb6a47554c31ada913071a3f8ab1");
});

test("YouTube's terms, Google's policy and Klipy's open with a tap, and only those", () => {
  const config = configured();
  assert.match(renderPage("terms", { config }), /<a href="https:\/\/www\.youtube\.com\/t\/terms">/);
  assert.match(renderPage("privacy", { config }), /<a href="https:\/\/www\.google\.com\/policies\/privacy">/);
  assert.match(renderPage("privacy", { config }), /<a href="https:\/\/klipy\.com\/support\/privacy-policy">/);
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
    // (The three addresses that open with a tap, shared/legalLinks.js, load nothing by themselves.)
    const without = Object.values(LEGAL_LINKS).reduce((page, href) => page.split(`<a href="${href}">`).join("<a>"), html);
    assert.doesNotMatch(without, /<script|<iframe|<object|<embed|https?:\/\/(?!ilov3u\.love)[a-z]/i, `${name}: nothing from outside`);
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
  // The UK age-check paragraph went with the 13 Dec texts (not offered in the UK at launch); the rule
  // that drops it stays, so it never comes back by accident.
  const owner = read("server/content/pages/privacy.md");
  assert.equal(owner.includes("<age-check provider>"), false);
  assert.equal(publishedMarkdown("Before.\n\nThe UK check uses <age-check provider>.\n\nAfter.\n").includes("<age-check provider>"), false);
  // The one sentence the server swaps until Klipy confirms is in the owner's text, whole.
  assert.ok(owner.includes("We don't let any of these providers use your information for their own advertising."));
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

test("lists/100 B: the app reads them in the app, never on the website: the terms and privacy at sign-in, all three in Us → Settings", async () => {
  const signIn = read("src/shared/opening/AppSignIn.jsx");
  // The line by the buttons, in LEGAL-IN-APP.md section 4's words; each page opens in the app's sheet.
  assert.match(signIn, /By continuing, you agree to the\{" "\}\s*\{\/\*[^*]*\*\/\}\s*<span className="app-signin__legal-keep">\s*<button type="button" className="app-signin__legal-link" onClick=\{\(\) => setPage\("terms"\)\}>\s*Terms\s*<\/button>\s*,\s*<\/span>\{" "\}\s*which have no tolerance for abuse/);
  // The two-phone run's sheet showed a line starting with "," (a button is one box): kept together.
  assert.match(read("src/shared/opening/AppSignIn.css"), /\.app-signin__legal-keep \{\s*white-space: nowrap;\s*\}/);
  assert.match(signIn, /onClick=\{\(\) => setPage\("privacy"\)\}>\s*Privacy Policy\s*<\/button>\{" "\}\s*says what we can and can’t see\./);
  assert.match(signIn, /<LegalSheet name=\{page\} onClose=\{\(\) => setPage\(null\)\} \/>/);
  // lists/110 fix 2: until both are published, no terms nobody can read: the test-version line, no links.
  assert.match(signIn, /export const TEST_VERSION_LINE = "this is a test version of ilov3u\. the terms and privacy policy arrive before launch ♡";/);
  assert.match(signIn, /const pages = usePagesPublished\(\);\s*if \(!pages\.terms \|\| !pages\.privacy\) return <p className="app-signin__legal app-signin__legal--test">\{TEST_VERSION_LINE\}<\/p>;/);
  // lists/109 rule 2: an account with no terms version is asked once they're published (the server
  // says which version; "agree" stores it), with "not now" until the next launch.
  const terms = read("src/world/legal/TermsSheet.jsx");
  assert.match(read("src/world/WorldShell.jsx"), /<AccountNotice \/>\s*<\/Guard>\s*\{\/\*[^*]*\*\/\}\s*<Guard [^>]*>\s*<TermsSheet \/>/);
  assert.match(terms, /account\?\.termsToAgree\?\.version/);
  assert.match(terms, /!account\?\.terms && pages\?\.terms && pages\?\.privacy/);
  assert.match(terms, /api\("\/account\/terms", \{ method: "POST", body: \{ version \} \}\)/);
  assert.match(terms, /if \(!version \|\| later === version \|\| firstNotice\(account\.data\)\) return null;/, "a notice goes first; not now waits for the next launch");
  assert.match(terms, />\s*agree\s*</);
  assert.match(terms, />\s*not now\s*</);
  // No link anywhere in the app opens one of the pages on the website.
  for (const file of ["src/shared/opening/AppSignIn.jsx", "src/world/me/AccountScreens.jsx", "src/world/chat/e2e.jsx", "src/world/chat/GifPicker.jsx", "src/lib/sitePages.js", "src/world/onboarding/StepLinks.jsx", "src/world/onboarding/GateSettings.jsx", "src/world/onboarding/PairHome.jsx", "src/world/legal/LegalSheet.jsx"]) {
    assert.doesNotMatch(read(file), /href=\{[^}]*(pageUrl|siteUrl)|\/(privacy|terms|support|health-data)#?\d*["`]/, file);
  }
  // #344 B6: the website's home page links to them (a browser only): drawn by AppSignIn only when it
  // can't sign in natively, and nothing at all in the app shell.
  assert.match(signIn, /\{!native && !dev && <SiteFooter \/>\}/);
  const footer = read("src/shared/opening/SiteFooter.jsx");
  assert.match(footer, /if \(isNativeApp\(\) \|\| !pages\.privacy \|\| !pages\.terms\) return null;/);
  assert.match(footer, /\{ href: "\/terms#7", label: "Remove an intimate picture" \}/);
  assert.match(footer, /\{ href: "\/health-data", label: "Consumer health data" \}/);
  // The sheet asks the server for text (GET /api/pages/:name/text) and keeps the last copy.
  const sheet = read("src/world/legal/LegalSheet.jsx");
  assert.match(sheet, /queryFn: \(\) => api\(`\/pages\/\$\{name\}\/text`\)/);
  assert.match(sheet, /keepPage\(name, query\.data\)/);
  assert.doesNotMatch(sheet, /dangerouslySetInnerHTML/, "text, never HTML");
});

test("#281 A6: GET /api/pages says which pages are published; the app links only to those (the E2E sheet's \"how it works\")", async () => {
  const { pagesPublished } = await import("../server/pages.js");
  // In production a page answers 503 until every legal value is set: then it isn't published.
  // Help too (the coordinator, 13 Dec): its contact lines come from the same values.
  assert.deepEqual(pagesPublished({ config: configured({ LEGAL_CONTACT_PHONE: "" }, "production") }), { privacy: false, terms: false, support: false, "health-data": false });
  assert.deepEqual(pagesPublished({ config: configured({}, "production") }), { privacy: true, terms: true, support: true, "health-data": true });
  assert.deepEqual(pagesPublished({ config: configured() }), { privacy: true, terms: true, support: true, "health-data": true });
  // The same rule as the page itself.
  for (const page of ["/privacy", "/terms", "/support", "/health-data"]) {
    assert.equal(pageResponse(page, { config: configured({ LEGAL_CONTACT_PHONE: "" }, "production") }).status, 503, page);
    assert.equal(pageResponse(page, { config: configured({}, "production") }).status, 200, page);
  }
  // One answer for both: the page itself asks pagesPublished.
  assert.match(read("server/pages.js"), /if \(!pagesPublished\(\{ config \}\)\[name\]\) \{/);
  // The route, outside the session check, cached for five minutes.
  assert.match(read("server/app.js"), /app\.get\("\/pages", \(c\) => \{\s*c\.header\("Cache-Control", "public, max-age=300"\);\s*return c\.json\(\{ published: pagesPublished\(\) \}\);/);
  // The app: nothing counts as published until the server says so; the sheet's link only then.
  const site = read("src/lib/sitePages.js");
  assert.match(site, /queryFn: \(\) => api\("\/pages"\)/);
  assert.match(site, /privacy: published\.privacy === true/);
  // The encryption sheet's "how it works" and the GIF notice's link, only for a published policy;
  // each opens the policy in the app at its section (2 and 5), never the website.
  assert.match(read("src/world/chat/e2e.jsx"), /\{pages\.privacy && \(\s*<button type="button" onClick=\{\(\) => setPolicy\(true\)\}>/);
  assert.match(read("src/world/chat/e2e.jsx"), /<LegalSheet name=\{policy \? "privacy" : null\} section=\{2\}/);
  assert.match(read("src/world/chat/GifPicker.jsx"), /\{pages\.privacy && \(\s*<button type="button" className="gif-first__policy"/);
  assert.match(read("src/world/chat/GifPicker.jsx"), /<LegalSheet name=\{policy \? "privacy" : null\} section=\{5\}/);
});

test("#276: /privacy#2 lands on section 2, \"What we can't read\" (each numbered section is its number's anchor)", () => {
  const html = renderPage("privacy", { config: configured() });
  assert.match(html, /<h2 id="2">2\. What we can(?:'|&#39;|’)t read<\/h2>/);
  for (const n of [1, 3, 4]) assert.match(html, new RegExp(`<h2 id="${n}">${n}\\. `));
  // Unnumbered headings get no id.
  assert.match(html, /<h2>The short version<\/h2>/);
});
