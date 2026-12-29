// The website's own pages (phase 6c): /privacy, /terms and /support on ilov3u.love, for App Store
// Connect's Privacy Policy and Support URLs, the sign-up links and Me → account → Help & contact.
//
// - The privacy policy and the terms are the owner's documents, kept here byte for byte
//   (content/pages/privacy.md and terms.md; their sha256 is checked by test-pages.mjs). They are
//   published by rule, at render time: their draft notes, draft header and "sources checked"
//   section are left out, "(DRAFT)" leaves the title, and the UK age-check paragraph (the UK isn't
//   offered at launch) is dropped. The support page (content/pages/support.md) is ours.
// - Their placeholders (`<app contact email>` and the rest) are filled from the server's
//   configuration at deploy (LEGAL_* variables, docs/deploy.md), never from values in the repo.
//   The pre-deploy check requires them (configuration.js legalIssues); a production server missing
//   one answers 503 for these pages; development shows which one is unset.
// - Plain HTML, no script, no cookie, no outside resource; every value is escaped.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { env } from "./env.js";
import { LEGAL_VARIABLES, legalIssues } from "./configuration.js";
import { LEGAL_LINKS } from "../shared/legalLinks.js";

const PAGES = {
  privacy: { file: "privacy.md", title: "Privacy Policy" },
  terms: { file: "terms.md", title: "Terms of Use" },
  support: { file: "support.md", title: "Help & contact" },
  // #344 B6 (finding 5; LEGAL-IN-APP.md 7.4, word for word): Washington's My Health My Data Act
  // wants its own page and link. In every page's footer, not the top row; the app doesn't show it.
  "health-data": { file: "health-data.md", title: "Consumer health data", footer: true },
};

/**
 * Every page's footer (#344 B6, finding 5; LEGAL-IN-APP.md section 3): "Remove an intimate picture"
 * opens the terms' section 7 (the TAKE IT DOWN Act's notice, for people without an account too),
 * and "Consumer health data" its own page.
 */
export const FOOTER_LINKS = Object.freeze([
  { href: "/terms#7", label: "Remove an intimate picture" },
  { href: "/health-data", label: "Consumer health data", page: "health-data" },
]);

/** Each placeholder and the configuration value that fills it (configuration.js `legal`). */
export const PLACEHOLDERS = Object.freeze({
  "<Owner legal name>": "ownerName",
  "<postal address>": "postalAddress",
  "<app contact email>": "contactEmail",
  "<app contact phone>": "contactPhone",
  "<US state>": "usState",
  "<effective date>": "effectiveDate",
  "<backup retention period>": "backupRetention",
});
/** The variable behind each value (docs/deploy.md). */
export { LEGAL_VARIABLES };

// Klipy hasn't confirmed in writing that it won't use ilov3u's GIF searches for advertising
// (the privacy policy's own draft note, section 9): until it does, the policy says so instead of
// promising that no provider does. Flip this once Klipy's written answer is in.
export const KLIPY_CONFIRMED_NO_ADS = false;
const NO_ADS_PROMISE = "We don't let any of these providers use your information for their own advertising.";
const NO_ADS_INTERIM =
  "Klipy's own privacy policy allows it to use search words, the GIFs viewed and the rough area of an internet address for advertising.";

const sources = {};
const source = (name) => (sources[name] ??= readFileSync(new URL(`./content/pages/${PAGES[name].file}`, import.meta.url), "utf8"));

const escape = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * The published markdown: the owner's draft material and the UK-only paragraph out (see the top of
 * this file). Works on blocks (runs of lines between blank lines).
 */
export function publishedMarkdown(markdown) {
  let text = markdown.replace(/\r\n/g, "\n");
  // Everything from the "sources checked for this draft" heading on.
  text = text.replace(/\n(?:---\n+)?## Sources checked[^\n]*\n[\s\S]*$/, "\n");
  // Every run of quoted lines (at any indent, a list item's too) that is the owner's note to us.
  const lines = text.split("\n");
  const out = [];
  for (let i = 0; i < lines.length; ) {
    if (!/^\s*>/.test(lines[i])) {
      out.push(lines[i++]);
      continue;
    }
    let j = i;
    while (j < lines.length && /^\s*>/.test(lines[j])) j++;
    if (!/Draft (note|status)/.test(lines.slice(i, j).join(" "))) out.push(...lines.slice(i, j));
    i = j;
  }
  // The UK's selfie age check (its paragraph): not offered at launch.
  text = out
    .join("\n")
    .split(/\n{2,}/)
    .filter((block) => block.trim() && !block.includes("<age-check provider>"))
    .join("\n\n");
  text = text.replace(/^# (.*) \(DRAFT\)$/m, "# $1");
  if (!KLIPY_CONFIRMED_NO_ADS) text = text.replace(NO_ADS_PROMISE, NO_ADS_INTERIM);
  // A rule left with nothing between it and the next one, or at the very end.
  return text.replace(/\n---\n\n---\n/g, "\n---\n").replace(/\n+---\s*$/, "\n");
}

/** The configured values (production has all of them; development shows what's unset). */
export function legalValues(config = env) {
  const values = {};
  for (const [key, name] of Object.entries(LEGAL_VARIABLES)) values[key] = config.legal?.[key] ?? `[${name} is set at deploy]`;
  return values;
}

function fill(text, values) {
  // A token per placeholder that survives the markdown pass; swapped for the escaped value last.
  let out = text;
  for (const [placeholder, key] of Object.entries(PLACEHOLDERS)) {
    const token = `\u0000${key}\u0000`;
    out = out.split(`\`${placeholder}\``).join(token).split(placeholder).join(token);
  }
  return out;
}

function value(key, values) {
  const v = escape(values[key]);
  if (key === "contactEmail" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values[key])) return `<a href="mailto:${v}">${v}</a>`;
  if (key === "contactPhone" && /^\+?[\d ()-]{6,}$/.test(values[key])) return `<a href="tel:${escape(values[key].replace(/[^\d+]/g, ""))}">${v}</a>`;
  return v;
}

function inline(text, values) {
  let out = escape(text);
  out = out.replace(/`([^`]+)`/g, (_, code) => `<code>${code}</code>`);
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?=[^*\w]|$)/g, "$1<em>$2</em>");
  out = out.replace(/\[([^\]]+)\]\(((?:https:\/\/|\/|mailto:)[^)\s]+)\)/g, (_, label, href) => `<a href="${href}">${label}</a>`);
  for (const [words, href] of Object.entries(LEGAL_LINKS)) out = out.split(words).join(`<a href="${href}">${words}</a>`);
  return out.replace(/\u0000(\w+)\u0000/g, (_, key) => value(key, values));
}

const isPlaceholderLine = (line) => /^\s*(\u0000\w+\u0000[\s,]*)+$/.test(line) || /^(Email|Phone|In the app):/.test(line.trim());

/** The small markdown the pages use: headings, rules, paragraphs, lists, tables and quotes. */
export function renderMarkdown(markdown, values) {
  const lines = fill(markdown, values).split("\n");
  const html = [];
  let i = 0;
  const para = [];
  const flush = () => {
    if (!para.length) return;
    // Lines join with a space, or a line break around a contact line (a name, an address, "Email:").
    const text = para.map((l, k) => (k > 0 && (isPlaceholderLine(l) || isPlaceholderLine(para[k - 1])) ? "\u0001" : k > 0 ? " " : "") + l.trim()).join("");
    html.push(`<p>${inline(text, values).replace(/\u0001/g, "<br>")}</p>`);
    para.length = 0;
  };
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      flush();
      i++;
    } else if (/^#{1,3} /.test(line)) {
      flush();
      const level = line.match(/^#+/)[0].length;
      const text = line.slice(level + 1).trim();
      // A numbered section ("## 2. What we can't see") is its number's anchor (/privacy#2): the app's
      // E2E sheet links there (#276).
      const number = level === 2 ? text.match(/^(\d+)\.\s/)?.[1] : null;
      html.push(`<h${level}${number ? ` id="${number}"` : ""}>${inline(text, values)}</h${level}>`);
      i++;
    } else if (/^---\s*$/.test(line)) {
      flush();
      html.push("<hr>");
      i++;
    } else if (/^\s*>/.test(line)) {
      flush();
      const quote = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) quote.push(lines[i++].replace(/^\s*>\s?/, ""));
      html.push(`<blockquote>${renderMarkdown(quote.join("\n"), values)}</blockquote>`);
    } else if (/^\|/.test(line)) {
      flush();
      const rows = [];
      while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = (row) => row.replace(/^\|/, "").replace(/\|\s*$/, "").split("|").map((c) => c.trim());
      const [head, , ...body] = rows;
      html.push(
        `<table><thead><tr>${cells(head).map((c) => `<th>${inline(c, values)}</th>`).join("")}</tr></thead><tbody>${body
          .map((r) => `<tr>${cells(r).map((c) => `<td>${inline(c, values)}</td>`).join("")}</tr>`)
          .join("")}</tbody></table>`,
      );
    } else if (/^(- |\d+\. )/.test(line)) {
      flush();
      const ordered = /^\d+\. /.test(line);
      const items = [];
      while (i < lines.length && (ordered ? /^\d+\. /.test(lines[i]) : /^- /.test(lines[i]))) {
        let item = lines[i++].replace(/^(- |\d+\. )/, "");
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*>/.test(lines[i])) item += ` ${lines[i++].trim()}`;
        // A blank line then an indented line continues the same item.
        while (i + 1 < lines.length && !lines[i].trim() && /^\s{2,}\S/.test(lines[i + 1])) {
          i++;
          while (i < lines.length && /^\s{2,}\S/.test(lines[i])) item += ` ${lines[i++].trim()}`;
        }
        items.push(`<li>${inline(item, values)}</li>`);
      }
      html.push(ordered ? `<ol>${items.join("")}</ol>` : `<ul>${items.join("")}</ul>`);
    } else {
      para.push(line);
      i++;
    }
  }
  flush();
  return html.join("\n");
}

// The v3 palette (brand/theme, setup 2j): text, text-muted, border, bg and primary-ink, light and dark.
const STYLE = `
:root{color-scheme:light dark;--ink:#46152a;--soft:#6a4150;--line:#ecdad4;--bg:#fff8f3;--link:#b3213f}
@media (prefers-color-scheme:dark){:root{--ink:#fdeeed;--soft:#e0c3c6;--line:#583b42;--bg:#1d0f14;--link:#ffa3b0}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
main{max-width:44rem;margin:0 auto;padding:2rem 1.25rem 4rem}h1{font-size:1.9rem;line-height:1.2}h2{margin-top:2.2rem;font-size:1.3rem}h3{font-size:1.1rem}
a{color:var(--link)}hr{border:0;border-top:1px solid var(--line);margin:2rem 0}code{font:inherit}
table{width:100%;border-collapse:collapse;font-size:.95rem;margin:1rem 0}th,td{text-align:left;vertical-align:top;border-top:1px solid var(--line);padding:.5rem .4rem}
blockquote{margin:1rem 0;padding:.2rem 1rem;border-left:3px solid var(--line);color:var(--soft)}
nav{display:flex;gap:1rem;flex-wrap:wrap;align-items:center;font-size:.95rem;margin-bottom:1rem}nav a[aria-current]{color:var(--soft);text-decoration:none}nav .brand img{display:block;height:28px;width:auto}
footer{margin-top:3rem;color:var(--soft);font-size:.9rem}footer nav{margin-bottom:.5rem}footer p{margin:0}
`;

/** A page's published markdown (support is ours, as it is; the policy and terms by rule). */
const pageMarkdown = (name) => (name === "support" || name === "health-data" ? source(name) : publishedMarkdown(source(name)));

/**
 * A page as the app reads it (lists/100 B; LEGAL-IN-APP.md section 2; GET /api/pages/:name/text):
 * `{ name, title, version, text }`. The text is the published markdown with its values written in as
 * plain words, never HTML. `version` is the text's own fingerprint; the website's page carries the
 * same one (<meta name="ilov3u-page-version">), so the App Store check (scripts/check-store-ready.mjs)
 * can tell that the app and the site show the same text.
 */
export function pageText(name, { config = env } = {}) {
  const page = PAGES[name];
  if (!page || !Object.hasOwn(PAGES, name)) return null;
  const values = legalValues(config);
  let text = pageMarkdown(name);
  for (const [placeholder, key] of Object.entries(PLACEHOLDERS)) text = text.split(`\`${placeholder}\``).join(values[key]).split(placeholder).join(values[key]);
  return { name, title: page.title, version: createHash("sha256").update(text).digest("hex").slice(0, 16), text, contact: contactOf(config) };
}

/**
 * The address and number the app makes tappable, with "copy" (#344 B7, finding 11; LEGAL-IN-APP.md
 * section 5): only once set and well formed, so the app never guesses at the words.
 */
function contactOf(config) {
  const email = typeof config.legal?.contactEmail === "string" ? config.legal.contactEmail.trim() : "";
  const phone = typeof config.legal?.contactPhone === "string" ? config.legal.contactPhone.trim() : "";
  return {
    ...(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? { email } : {}),
    ...(/^\+?[\d ()-]{6,}$/.test(phone) ? { phone } : {}),
  };
}

/**
 * The terms' version, stored with each new account (lists/100 A6; LEGAL-IN-APP.md section 4): the
 * date at the top of the terms (LEGAL_EFFECTIVE_DATE), then the text's own fingerprint, so a
 * typo fixed under the same date still tells the two texts apart. "unpublished" stands for the
 * date while it isn't set (development, and TestFlight testers before the owner's seven values).
 */
export function termsVersion({ config = env } = {}) {
  // (Only stored once the pages are published: lib/account.js agreedTerms.)
  const date = config.legal?.effectiveDate;
  const dated = typeof date === "string" && date && !legalIssues(config).length ? date.trim() : "unpublished";
  return `${dated} ${pageText("terms", { config }).version}`;
}

/** A page's whole HTML. */
export function renderPage(name, { config = env } = {}) {
  const page = PAGES[name];
  if (!page) return null;
  const values = legalValues(config);
  const markdown = pageMarkdown(name);
  const links = Object.entries(PAGES)
    .filter(([, p]) => !p.footer)
    .map(([key, p]) => `<a href="/${key}"${key === name ? ' aria-current="page"' : ""}>${escape(p.title)}</a>`)
    .join("");
  const footer = FOOTER_LINKS.map((l) => `<a href="${l.href}"${l.page === name ? ' aria-current="page"' : ""}>${escape(l.label)}</a>`).join("");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ilov3u · ${escape(page.title)}</title>
<meta name="ilov3u-page-version" content="${pageText(name, { config }).version}">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>${STYLE}</style>
</head>
<body>
<main>
<nav aria-label="ilov3u pages"><a href="/" class="brand"><img src="/wordmark.svg" alt="ilov3u" height="28"></a>${links}</nav>
${renderMarkdown(markdown, values)}
<footer><nav aria-label="more from ilov3u">${footer}</nav><p>ilov3u.love</p></footer>
</main>
</body>
</html>
`;
}

const HEADERS = {
  "X-Content-Type-Options": "nosniff",
  // img-src: the site's own wordmark and favicons (setup 2i), nothing else.
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  "Referrer-Policy": "no-referrer",
};

/**
 * Whether each page is published (GET /api/pages, and what GET /privacy, /terms and /support serve):
 * in production, only once every legal value is set; until then each page answers 503, so the app
 * hides its links to it (#281 A6). Help too (the coordinator, 13 Dec): its contact lines come from the
 * same values. The one answer both use, so the app is never told a page is up that isn't.
 */
export function pagesPublished({ config = env } = {}) {
  // Every page waits for the same seven values (#344 B6: the health page names the address too).
  const legal = !(config.isProd && legalIssues(config).length);
  return Object.fromEntries(Object.keys(PAGES).map((name) => [name, legal]));
}

/**
 * Answers GET /privacy, /terms and /support (scripts/serve.mjs); anything else: null. In production
 * a page whose values aren't all set answers 503, "not published yet": never a placeholder.
 */
export function pageResponse(pathname, { config = env } = {}) {
  const name = pathname.replace(/\/+$/, "").replace(/^\//, "");
  if (!Object.hasOwn(PAGES, name)) return null;
  if (!pagesPublished({ config })[name]) {
    return new Response("<!doctype html><meta charset=utf-8><title>ilov3u</title><p>This page isn’t published yet.</p>\n", {
      status: 503,
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", ...HEADERS },
    });
  }
  return new Response(renderPage(name, { config }), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      ...HEADERS,
    },
  });
}
