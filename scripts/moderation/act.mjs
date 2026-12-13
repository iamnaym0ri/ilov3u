#!/usr/bin/env node
// Moderation's actions on a person or a space (lists/100 A4; the legal audit's gaps 3 and 9), with
// ILOV3U_OPS_KEY in the terminal (ops.mjs). Every one is recorded with its time and the report it
// answers (--report, optional).
//
//   node act.mjs warn <account id> --text "<words>" [--report <id> --read <folder>]
//                                                     a warning, shown once in the app
//   node act.mjs info <account id> --text "<words>" [--report <id> --read <folder>]
//                                                     a message for one person (not a warning), such
//                                                     as telling a reporter we acted
//   node act.mjs suspend <account id> [--text "<words>"] [--report <id> [--read <folder>]] [--erase]
//                                                     nothing works until it's lifted; the phones show
//                                                     the words and keep what they hold. With a live
//                                                     legal hold on the report, the person or their
//                                                     space, --text is required: the default words say
//                                                     "after a report". --erase: see below
//   node act.mjs unsuspend <account id> [--report <id>]
//   node act.mjs close-space <space id> [--report <id>]   its 7 days start; nobody reopens it
//   node act.mjs close-account <account id> [--report <id>] the account's own deletion; its Apple
//                                                     account can't start a new one
//   node act.mjs notice --kind update|breach|info --text "<words>"   every active account, once
//                                                     (a breach reaches suspended accounts too)
//
// A notice reads as "a message from ilov3u" in the app; up to 600 characters, plain text.
//
// WHAT SUSPENDING DOES TO THE PHONE (lists/111 fix 4, #352): nothing is revoked. Every request,
// refresh and extension call is refused while it lasts, no push reaches the person, a live
// connection ends at once, and the phone shows the words and nothing of the couple's (no widgets,
// Siri or lock screen buttons). It keeps its token and what it holds, asks again whenever the app
// opens, and after unsuspend carries on as the same device, with its history.
//
// --erase (an intimate picture shared without consent; also on an account already suspended; never
// for a minor's-safety report, which the server refuses: it could destroy evidence): every device
// is signed out as "revoked", and each phone then erases what it kept (src/lib/session.js
// forgetSession): the opened messages, photos and files, and its place in the space's encrypted
// group. The account's keys stay in that phone's Keychain, and so does a recovery code kept in
// iCloud Keychain. The tool says what the person loses and asks (type "yes", or pass --yes). After
// unsuspend, to see their history again the person needs one of:
//   - their recovery code (the synced one, or typed in): the history comes back from the key backup;
//   - another of their own phones that's still in the space, to link this one;
//   - their partner: "start over", then the partner checks the new safety code and brings them back.
// With none of these they see only what's new from then on (their partner keeps the history).
//
// A notice's words are NOT end-to-end encrypted (lists/109 rule 3): the server stores them as plain
// text (account_notices.text) and could read them, unlike everything a couple writes. So this tool
// says so and asks before it sends any (type "yes", or pass --yes), and it never sends a couple's
// own words:
// - no quotation marks at all (the server refuses them too);
// - words about a report are checked against that report: --read <the folder from fetch.mjs --out,
//   or a report.json> is opened with the moderation private key (--key, default
//   ~/.ilov3u-moderation/moderation.key, as read.mjs), and a text that shares 4 words in a row, or
//   16 letters in a row, with the report's note or any reported item is refused. Write it in your
//   own words (6 in a row for Chinese, Japanese or Korean). The refusal never prints the matching words.
// The phone gets a push with no words in it ("something new ♡"); the app shows the notice when it
// opens.
import { readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { isMain, opsCall } from "./ops.mjs";
import { openReport } from "./report-seal.mjs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const USAGE = "usage: act.mjs warn|info|suspend|unsuspend|close-account <account id> | close-space <space id> | notice --kind <kind> --text <words> [--text <words>] [--report <id>] [--read <folder>] [--erase] [--yes]";

/** What the tool says before a suspension (#352): nothing is lost; the phones wait. */
export const SUSPEND_WARNING = [
  "suspending revokes nothing: they can't use ilov3u on any device and get no pushes until you lift it,",
  "and their phones keep what they hold. after unsuspend each phone carries on as the same device.",
].join("\n");
/** What --erase costs the person (#352), in one line, before the question. */
export const ERASE_WARNING =
  "--erase: every phone of theirs erases what it kept (opened messages, photos, files, its place in the group); after unsuspend, their history comes back only with their recovery code, another of their phones, or their partner's help.";

/** Same marks as the server's QUOTE_MARKS (server/lib/moderation.js); an apostrophe (’) is fine. */
export const QUOTE_MARKS = /["“”„‟«»‹›「」『』〝〞＂]/u;
export const SHARED_WORDS = 4;
export const SHARED_LETTERS = 16;
/** Chinese, Japanese and Korean pack a phrase into a few characters: 6 in a row is a quote. */
export const SHARED_CJK = 6;
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

/** What the tool says before it sends any words. */
export const READABLE_WARNING = [
  "this notice's words are readable by the ilov3u server: it stores them as plain text, unlike",
  "everything a couple writes, which is end-to-end encrypted. never quote a couple's own words.",
  'the phone gets a push with no words in it ("something new ♡") and shows the notice in the app.',
].join("\n");

/** The request one command line makes: { route, body, read?, key?, yes }. */
export function actRequest(args) {
  const [verb, target] = args;
  const value = (flag) => {
    const at = args.indexOf(flag);
    return at >= 0 ? args[at + 1] : undefined;
  };
  const report = value("--report");
  if (report !== undefined && !UUID.test(report)) throw new Error("--report needs a report id");
  const text = value("--text");
  if (text !== undefined && QUOTE_MARKS.test(text)) throw new Error("no quotation marks: a notice never quotes anyone. write it in your own words.");
  const read = value("--read");
  const key = value("--key");
  const local = { ...(read ? { read } : {}), ...(key ? { key } : {}), yes: args.includes("--yes") };
  const erase = args.includes("--erase");
  if (erase && verb !== "suspend") throw new Error("--erase goes with suspend only");
  const extra = { ...(report ? { reportId: report } : {}), ...(text !== undefined ? { text } : {}) };
  if (verb === "notice") {
    const kind = value("--kind");
    if (!["update", "breach", "info"].includes(kind) || !text?.trim()) throw new Error(USAGE);
    return { route: "notices", body: { kind, text }, ...local };
  }
  if (!UUID.test(target ?? "")) throw new Error(USAGE);
  if (verb === "warn" || verb === "info") {
    if (!text?.trim()) throw new Error(`${verb} needs --text`);
    if (report && !read) throw new Error(`${verb === "warn" ? "a warning" : "a message"} about a report is checked against it first: add --read <the folder from fetch.mjs --out>`);
    return { route: `accounts/${target}/${verb === "warn" ? "warn" : "notice"}`, body: extra, ...local };
  }
  if (verb === "suspend") {
    if (report && text?.trim() && !read) throw new Error("words about a report are checked against it first: add --read <the folder from fetch.mjs --out>");
    return { route: `accounts/${target}/suspend`, body: { ...extra, ...(erase ? { erase: true } : {}) }, ...local, suspend: true, ...(erase ? { erase: true } : {}) };
  }
  if (verb === "unsuspend") return { route: `accounts/${target}/unsuspend`, body: report ? { reportId: report } : {} };
  if (verb === "close-account") return { route: `accounts/${target}/close`, body: report ? { reportId: report } : {} };
  if (verb === "close-space") return { route: `spaces/${target}/close`, body: report ? { reportId: report } : {} };
  throw new Error(USAGE);
}

// Lower case, one kind of apostrophe, letters and digits only, single spaces.
const plain = (text) =>
  String(text)
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[^\p{L}\p{N}']+/gu, " ")
    .trim();

/** Every string inside a value (a reported item's JSON), deepest first doesn't matter. */
function strings(value, out = []) {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) for (const v of value) strings(v, out);
  else if (value && typeof value === "object") for (const v of Object.values(value)) strings(v, out);
  return out;
}

/** The words a couple wrote, as a report shows them: its note and every reported item's content. */
export function reportWords(opened) {
  const out = [];
  if (typeof opened?.note === "string") out.push(opened.note);
  for (const item of opened?.items ?? []) {
    if (typeof item?.plaintext !== "string") continue;
    const text = Buffer.from(item.plaintext, "base64").toString("utf8");
    try {
      strings(JSON.parse(text), out);
    } catch {
      out.push(text);
    }
  }
  return out.filter((s) => plain(s).length > 0);
}

/**
 * Whether `text` quotes any of `words`: 4 words in a row, or 16 letters in a row (spaces left out,
 * for scripts written without them). Returns the reason, never the words; null when it's fine.
 */
export function quotes(text, words) {
  if (QUOTE_MARKS.test(text)) return "quotation marks";
  const mine = plain(text);
  const myWords = mine.split(" ").filter(Boolean);
  const myLetters = mine.replace(/ /g, "");
  for (const source of words) {
    const theirs = plain(source);
    const theirWords = theirs.split(" ").filter(Boolean);
    const runs = new Set();
    for (let i = 0; i + SHARED_WORDS <= theirWords.length; i++) runs.add(theirWords.slice(i, i + SHARED_WORDS).join(" "));
    for (let i = 0; i + SHARED_WORDS <= myWords.length; i++) if (runs.has(myWords.slice(i, i + SHARED_WORDS).join(" "))) return `${SHARED_WORDS} words in a row from the report`;
    const letters = theirs.replace(/ /g, "");
    for (let i = 0; i + SHARED_LETTERS <= myLetters.length; i++) if (letters.includes(myLetters.slice(i, i + SHARED_LETTERS))) return `${SHARED_LETTERS} letters in a row from the report`;
    for (let i = 0; i + SHARED_CJK <= myLetters.length; i++) {
      const run = myLetters.slice(i, i + SHARED_CJK);
      if ([...run].every((ch) => CJK.test(ch)) && letters.includes(run)) return `${SHARED_CJK} characters in a row from the report`;
    }
  }
  return null;
}

/** Opens the fetched report (folder or report.json) and checks it is the one --report names. */
export function openFetched(read, reportId, keyFile = path.join(homedir(), ".ilov3u-moderation", "moderation.key")) {
  const file = statSync(read).isDirectory() ? path.join(read, "report.json") : read;
  const { report } = JSON.parse(readFileSync(file, "utf8"));
  if (!report?.id || report.id !== reportId) throw new Error("--read is a different report from --report");
  return openReport(readFileSync(keyFile, "utf8").trim(), Buffer.from(report.sealed, "base64"));
}

/**
 * Before any words go: the quote check, then the warning and the question. `ask` answers the
 * question (a terminal prompt); --yes answers it. Throws when it mustn't send.
 */
export async function beforeSending(request, { ask, say = (line) => console.error(line) } = {}) {
  if (request.suspend) say(request.erase ? ERASE_WARNING : SUSPEND_WARNING);
  const text = request.body?.text;
  const words = typeof text === "string" && text.trim() !== "";
  if (words && request.read) {
    const why = quotes(text, reportWords(openFetched(request.read, request.body.reportId, request.key)));
    if (why) throw new Error(`refused: the text has ${why}. a notice never quotes a couple's own words: write it in your own words.`);
  }
  if (words) say(READABLE_WARNING);
  // Words to send, or phones to erase: the one question.
  if (!words && !request.erase) return;
  if (request.yes) return;
  if (!ask) throw new Error("not sent: answer yes in a terminal, or pass --yes");
  const answer = await ask(request.erase ? 'erase their phones? type "yes": ' : 'send it? type "yes": ');
  if (String(answer).trim().toLowerCase() !== "yes") throw new Error("not sent");
}

if (isMain(import.meta.url)) {
  try {
    const request = actRequest(process.argv.slice(2));
    const terminal = process.stdin.isTTY ? createInterface({ input: process.stdin, output: process.stderr }) : null;
    try {
      await beforeSending(request, { ask: terminal ? (q) => terminal.question(q) : null });
    } finally {
      terminal?.close();
    }
    const { status, data } = await opsCall(request.route, request.body);
    console.log(JSON.stringify(data, null, 2));
    // #344 B4 (finding 17): the default words say "after a report", which a hold mustn't tip off.
    if (data?.error === "words_needed") console.error('a legal hold names this report, person or space: write the words yourself with --text "<words>" (never "after a report").');
    if (data?.error === "no_erase_minor_safety") console.error("a minor's-safety report names this person: --erase could destroy evidence, so it's refused. suspend without it.");
    process.exit(status < 300 ? 0 : 1);
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
}
