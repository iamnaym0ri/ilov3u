// The privacy policy, terms and help inside the app (lists/100 B; LEGAL-IN-APP.md section 2): the
// server sends the finished text (GET /api/pages/:name/text, server/pages.js), never HTML, and the
// app draws it itself from this small reading of it. Only what the two files use is understood:
// headings (## and ###), paragraphs, bold, bulleted and numbered lists and horizontal rules.
// Anything else stays plain text, so nothing the server sends can become markup, or a link other than
// the few addresses in shared/legalLinks.js.
//
// The last copy of each page is kept on the phone (localStorage), so the pages open offline.

import { LEGAL_LINKS } from "../../shared/legalLinks.js";

/** The pages the app shows, and what each is called. */
export const LEGAL_PAGES = Object.freeze({
  privacy: "Privacy Policy",
  terms: "Terms of Use",
  support: "Help & contact",
});

/**
 * A line of text as spans: `{ text, bold }`. `**bold**` is the only mark; backticks and single
 * stars are taken away, keeping their words.
 */
export function spans(text) {
  const out = [];
  const plain = (t) => t.replace(/`([^`]*)`/g, "$1").replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?=[^*\w]|$)/g, "$1$2");
  let rest = String(text ?? "");
  for (let at = rest.indexOf("**"); at >= 0; at = rest.indexOf("**")) {
    const end = rest.indexOf("**", at + 2);
    if (end < 0) break;
    if (at > 0) out.push({ text: plain(rest.slice(0, at)), bold: false });
    out.push({ text: plain(rest.slice(at + 2, end)), bold: true });
    rest = rest.slice(end + 2);
  }
  if (rest) out.push({ text: plain(rest), bold: false });
  return out.filter((s) => s.text);
}

// A line that starts with "Email:", "Phone:" or "In the app:" begins on a line of its own
// (LEGAL-IN-APP.md section 2). A line ending with a comma doesn't (#344 B7, finding 12): that cut
// sentences in half; every other line of a paragraph joins the one before it.
const OWN_LINE = /^(Email|Phone|In the app):/;

/** A section heading's number ("2. What we can't read" → "2"), for opening the page at it. */
export const sectionOf = (title) => /^(\d+)\.\s/.exec(title)?.[1] ?? null;

/**
 * The page's text as blocks: `{ type: "h1" | "h2" | "h3", text, id }`, `{ type: "p", lines }` (each
 * line its spans), `{ type: "ul" | "ol", items }` (each item its spans), `{ type: "hr" }`.
 */
export function blocks(markdown) {
  const lines = String(markdown ?? "").replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let para = [];
  let list = null;
  const ids = new Set();
  const idFor = (text) => {
    const n = sectionOf(text);
    let id = n ? `section-${n}` : `section-${text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "part"}`;
    while (ids.has(id)) id += "-2";
    ids.add(id);
    return id;
  };
  const flushPara = () => {
    if (!para.length) return;
    const joined = [];
    for (const line of para) {
      if (!joined.length || OWN_LINE.test(line)) joined.push(line);
      else joined[joined.length - 1] += ` ${line}`;
    }
    out.push({ type: "p", lines: joined.map(spans) });
    para = [];
  };
  const flushList = () => {
    if (list) out.push({ type: list.type, items: list.items.map(spans) });
    list = null;
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    const trimmed = line.trim();
    const heading = /^(#{1,3})\s+(.*)$/.exec(trimmed);
    const bullet = /^[-*+]\s+(.*)$/.exec(trimmed);
    const numbered = /^\d+[.)]\s+(.*)$/.exec(trimmed);
    if (!trimmed) {
      flushPara();
      if (list) list.gap = true;
      continue;
    }
    if (heading) {
      flushPara();
      flushList();
      const text = heading[2].replace(/\s+#+$/, "").replace(/\*\*/g, "");
      out.push({ type: `h${heading[1].length}`, text, id: idFor(text) });
    } else if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flushPara();
      flushList();
      out.push({ type: "hr" });
    } else if (bullet || numbered) {
      flushPara();
      const type = bullet ? "ul" : "ol";
      if (list && list.type !== type) flushList();
      list ??= { type, items: [] };
      list.gap = false;
      list.items.push((bullet ?? numbered)[1]);
    } else if (list && !list.gap && /^\s+/.test(line)) {
      // A list item's continuation line.
      list.items[list.items.length - 1] += ` ${trimmed}`;
    } else if (/^>/.test(trimmed)) {
      // A quote: its words, as a paragraph (the published texts have none; drafts' notes never arrive).
      flushList();
      para.push(trimmed.replace(/^>\s?/, ""));
    } else {
      flushList();
      para.push(trimmed);
    }
  }
  flushPara();
  flushList();
  return out;
}

/**
 * The contact address and number inside a line's spans (#344 B7, finding 11): each becomes its own
 * span with `contact: "email" | "phone"` and `href` (mailto: or tel:), which the sheet draws as a tap
 * to write or call, with "copy". `contact` is the server's `{ email?, phone? }` (server/pages.js
 * pageText); only those exact words are marked, never a guess.
 */
export function withContacts(line, contact = {}) {
  const marks = [
    ...Object.entries(LEGAL_LINKS).map(([value, href]) => ({ value, kind: "page", href })),
    ...(contact?.email ? [{ value: contact.email, kind: "email", href: `mailto:${contact.email}` }] : []),
    ...(contact?.phone ? [{ value: contact.phone, kind: "phone", href: `tel:${contact.phone.replace(/[^\d+]/g, "")}` }] : []),
  ];
  if (!marks.length) return line;
  let out = line;
  for (const mark of marks) {
    out = out.flatMap((span) => {
      if (span.contact || !span.text.includes(mark.value)) return [span];
      const parts = span.text.split(mark.value);
      return parts.flatMap((text, i) => [
        ...(text ? [{ ...span, text }] : []),
        ...(i < parts.length - 1 ? [{ ...span, text: mark.value, contact: mark.kind, href: mark.href }] : []),
      ]);
    });
  }
  return out;
}

/** The date a page states at its top ("Effective date: 1 March 2027", "Last updated: …"), or null. */
export function pageDate(markdown) {
  // "**Last updated, and in effect from:** 1 March 2027" (both texts' second line).
  const match = /^\**(?:Last updated|Effective date)[^:\n]*:\**\s*(.+?)\s*$/im.exec(String(markdown ?? ""));
  return match ? match[1].replace(/\*\*|`/g, "").trim() : null;
}

/**
 * The page as the app lays it out: its title, its date, "The short version" (when it has one),
 * the table of sections (each `{ id, text }`), and every block in order.
 */
export function legalPage(markdown) {
  const all = blocks(markdown);
  const title = all.find((b) => b.type === "h1")?.text ?? null;
  const body = all.filter((b) => b.type !== "h1");
  const shortAt = body.findIndex((b) => b.type === "h2" && /^the short version$/i.test(b.text));
  let short = [];
  let rest = body;
  if (shortAt >= 0) {
    const end = body.findIndex((b, i) => i > shortAt && b.type === "h2");
    short = body.slice(shortAt + 1, end < 0 ? body.length : end);
    // lists/113 fix 3: the text's own `---` before the contents isn't part of the card.
    while (short.length && short[short.length - 1].type === "hr") short = short.slice(0, -1);
    rest = [...body.slice(0, shortAt), ...(end < 0 ? [] : body.slice(end))];
  }
  const sections = rest.filter((b) => b.type === "h2").map((b) => ({ id: b.id, text: b.text, number: sectionOf(b.text) }));
  return { title, date: pageDate(markdown), short, sections, blocks: rest };
}

// ---------- The copy kept on the phone ----------

const KEY = (name) => `ilov3u.page.${name}`;

/** The last copy of a page this phone fetched: `{ text, version, contact, at }`, or null. */
export function keptPage(name, storage = globalThis.localStorage) {
  try {
    const kept = JSON.parse(storage?.getItem(KEY(name)) ?? "null");
    return kept && typeof kept.text === "string" ? kept : null;
  } catch {
    return null;
  }
}

export function keepPage(name, page, storage = globalThis.localStorage) {
  try {
    storage?.setItem(KEY(name), JSON.stringify({ text: page.text, version: page.version ?? null, contact: page.contact ?? null, at: Date.now() }));
  } catch {
    // A full or missing store only costs the offline copy.
  }
}
