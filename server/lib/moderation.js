// Moderation's actions (lists/100 A3, A4 and A9; the legal audit's gaps 1, 3, 9 and 13), behind
// the ops key (routes/admin.js) for the tools in scripts/moderation/.
//
// - Removing reported items: only ids the report named; for `minor_safety`, only once a legal hold
//   has copied them (lib/holds.js). Each goes the way its author's own delete does (a tombstone,
//   its files released and removed), and both phones drop it, its opened copies and its
//   notification at their next sync (the core's tombstone; CorePlugin.forgetGone).
// - Warning, suspending (and lifting it), closing a space, closing an account. A suspension revokes
//   nothing (#352): the phones wait, keeping what they hold, and carry on as the same devices once
//   it's lifted. Only `erase` (an intimate picture shared without consent) signs every device out,
//   and each phone then erases what it kept.
// - One notice for a person, "a message from ilov3u", shown once in the app (account_notices): a
//   warning, a suspension, and the announcements the policy and terms promise (a change, a breach).
//   Its words are readable by the server, unlike everything a couple sees (lists/109 rule 3): they
//   never quote a couple (no quotation marks here; act.mjs checks a report's own words), and a
//   warning or an announcement goes out with a wordless push (push/content.js pushNotice).
//
// Every action is written down with its time and the report it answers (moderation_actions). A row
// goes 2 years after it was made or when its report goes, whichever is later (lists/109 rule 1: a
// report stays 2 years after its case closes, lib/reports.js), and a live legal hold on its report,
// its person or its space pauses it.

import { and, desc, eq, gt, inArray, isNotNull, isNull, lt, notExists, notInArray, or, sql } from "drizzle-orm";
import { schema } from "../db/client.js";
import { forSpace } from "../db/space.js";
import { liveDevices, revokeAllDevices } from "../auth/tokens.js";
import { deleteAccount, rememberClosedByUs } from "./account.js";
import { removeItems } from "./delivery.js";
import { later, pushNotice } from "../push/content.js";
import { endLive, publish } from "./realtime.js";
import { closeSpaceForModeration } from "./spaceLife.js";
import { pagesPublished } from "../pages.js";

const { accountNotices, legalHolds, moderationActions, reports, users } = schema;

/** The longest notice text, and the kinds a notice can be. */
export const NOTICE_MAX = 600;
export const NOTICE_KINDS = Object.freeze(["warning", "suspension", "update", "breach", "info"]);
/** How long the action log is kept (a closed report's 2 years), and a seen notice. */
export const ACTION_KEEP_DAYS = 730;
export const SEEN_NOTICE_KEEP_DAYS = 365;
/**
 * What a suspended person reads when they try to sign in, unless the operator wrote their own. #359
 * (lists/113): the help page is named only once it's published, as the app names it ("help &
 * contact"); until then the words leave it out (SUSPENDED_WORDS_UNPUBLISHED). Chosen when they're
 * read (suspensionWords), so a suspension from before the page was published names it afterwards.
 */
export const SUSPENDED_WORDS = "your account is paused after a report, while we look into it. you can’t use ilov3u until then. if you think this is a mistake, write to us: the address is on the help & contact page.";
export const SUSPENDED_WORDS_UNPUBLISHED = "your account is paused after a report, while we look into it. you can’t use ilov3u until then.";
// Build 7's default, kept in suspensions made then: read as the default.
const SUSPENDED_WORDS_BUILD7 = "your account is paused after a report, while we look into it. you can’t use ilov3u until then. if you think this is a mistake, write to us: the address is on the support page.";
const DEFAULT_SUSPENDED = new Set([SUSPENDED_WORDS, SUSPENDED_WORDS_UNPUBLISHED, SUSPENDED_WORDS_BUILD7]);
/** The default words, as the help page stands now (server/pages.js pagesPublished). */
export const suspendedWords = ({ published = pagesPublished().support } = {}) => (published ? SUSPENDED_WORDS : SUSPENDED_WORDS_UNPUBLISHED);

export class ModerationError extends Error {
  constructor(status, code, extra = {}) {
    super(code);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

const DAY = 86_400_000;
const words = (text) => (typeof text === "string" ? text.trim() : "");

async function reportOf(db, reportId) {
  if (!reportId) return null;
  const [report] = await db.select().from(reports).where(eq(reports.id, reportId));
  if (!report) throw new ModerationError(404, "no_report");
  return report;
}

async function userOf(db, userId) {
  const [user] = await db.select({ id: users.id, status: users.status }).from(users).where(eq(users.id, userId));
  if (!user || user.status === "deleted") throw new ModerationError(404, "no_user");
  return user;
}

/** Writes one action down. */
async function logAction(db, { action, reportId = null, userId = null, spaceId = null, itemIds = [], now }) {
  const [row] = await db.insert(moderationActions).values({ action, reportId, userId, spaceId, itemIds, createdAt: now }).returning({ id: moderationActions.id });
  return row.id;
}

async function leaveNotice(db, userId, kind, text, now) {
  const [row] = await db.insert(accountNotices).values({ userId, kind, text, createdAt: now }).returning({ id: accountNotices.id });
  return row.id;
}

/**
 * Quotation marks (lists/109 rule 3): a notice's words are readable by the server, unlike anything a
 * couple writes, so a notice never quotes them. The operator's tool checks a report's own words
 * (scripts/moderation/act.mjs); this refuses the quoting itself. An apostrophe (’) is fine.
 */
export const QUOTE_MARKS = /["“”„‟«»‹›「」『』〝〞＂]/u;

const checkedText = (text, { required = true } = {}) => {
  const t = words(text);
  if ((required && !t) || t.length > NOTICE_MAX) throw new ModerationError(400, "bad_text");
  if (QUOTE_MARKS.test(t)) throw new ModerationError(400, "no_quotes");
  return t;
};

/** Whether a hold that isn't released names the report. */
async function heldReport(db, reportId, now) {
  const [hold] = await db
    .select({ id: legalHolds.id })
    .from(legalHolds)
    .where(and(eq(legalHolds.reportId, reportId), isNull(legalHolds.releasedAt), gt(legalHolds.keepUntil, now)))
    .limit(1);
  return Boolean(hold);
}

/**
 * Removes reported items (gap 1). Refuses any id the report didn't name, and a `minor_safety`
 * report's until a hold has copied them. Returns what went, what had already gone and what the
 * space never had; null for an unknown report.
 */
export async function removeReported(db, reportId, itemIds, now = new Date()) {
  const [report] = await db.select().from(reports).where(eq(reports.id, reportId));
  if (!report) return null;
  const listed = new Set((Array.isArray(report.itemIds) ? report.itemIds : []).filter((id) => typeof id === "string"));
  const ids = [...new Set(itemIds)];
  const outside = ids.filter((id) => !listed.has(id));
  if (!ids.length || outside.length) throw new ModerationError(400, "not_in_report", { ids: outside });
  if (report.reason === "minor_safety" && !(await heldReport(db, report.id, now))) throw new ModerationError(409, "hold_first");
  if (!report.spaceId) throw new ModerationError(409, "no_space");
  const { removed, already, missing } = await removeItems(forSpace(db, report.spaceId), ids, now);
  // The phones learn it at their next sync; one open now hears it at once (as expireViewOnce does).
  if (removed.length) await publish(report.spaceId, "sync", {}).catch(() => {});
  const action = await logAction(db, { action: "remove", reportId: report.id, userId: report.reportedId, spaceId: report.spaceId, itemIds: removed, now });
  return { reportId: report.id, action, removed, already, missing, at: now.toISOString() };
}

/** A warning (gap 3): the operator's words, shown once in the app as "a message from ilov3u". */
export async function warnUser(db, userId, { reportId = null, text } = {}, now = new Date()) {
  const t = checkedText(text);
  await userOf(db, userId);
  await reportOf(db, reportId);
  const notice = await leaveNotice(db, userId, "warning", t, now);
  const action = await logAction(db, { action: "warn", reportId, userId, now });
  // A push with no words (rule 3): the app shows the notice when it opens.
  later(pushNotice(db, [userId], { now }));
  return { userId, action, notice, at: now.toISOString() };
}

/**
 * "info" for one person (#344 B4, finding 16): telling a reporter we've acted, say. Shown once in
 * the app like any notice, with a wordless push, and logged as a notice, never as a warning.
 */
export async function noticeOne(db, userId, { reportId = null, text } = {}, now = new Date()) {
  const t = checkedText(text);
  await userOf(db, userId);
  await reportOf(db, reportId);
  const notice = await leaveNotice(db, userId, "info", t, now);
  const action = await logAction(db, { action: "notice_info", reportId, userId, now });
  later(pushNotice(db, [userId], { now }));
  return { userId, action, notice, at: now.toISOString() };
}

/** Whether a live legal hold names the report, the person or their space. */
async function heldAround(db, { reportId, userId }, now) {
  const [space] = await db.select({ id: schema.spaceMembers.spaceId }).from(schema.spaceMembers).where(and(eq(schema.spaceMembers.userId, userId), isNull(schema.spaceMembers.leftAt))).limit(1);
  const names = [
    ...(reportId ? [eq(legalHolds.reportId, reportId)] : []),
    eq(legalHolds.userId, userId),
    ...(space ? [eq(legalHolds.spaceId, space.id)] : []),
  ];
  const [hold] = await db
    .select({ id: legalHolds.id })
    .from(legalHolds)
    .where(and(or(...names), isNull(legalHolds.releasedAt), gt(legalHolds.keepUntil, now)))
    .limit(1);
  return Boolean(hold);
}

/** Whether a minor's-safety report is the one given, or still open about this person (#352). */
async function minorSafetyAround(db, userId, report) {
  if (report?.reason === "minor_safety") return true;
  const [open] = await db
    .select({ id: reports.id })
    .from(reports)
    .where(and(eq(reports.reason, "minor_safety"), or(eq(reports.reportedId, userId), eq(reports.reporterId, userId)), isNull(reports.closedAt)))
    .limit(1);
  return Boolean(open);
}

/**
 * Suspends an account (gap 3; #352). It revokes nothing: the devices, their sessions and extension
 * keys stay, but every request, refresh and extension call is refused while it lasts (auth/tokens.js
 * checks the account is active), no push reaches it (db/members.js personIsActive), and its live
 * connections end at once (realtime.js endLive). The phone keeps its token and what it holds, shows
 * the suspension's words, and carries on as the same device once it's lifted. Sign-in shows the
 * same words (routes/auth.js). With a live legal hold around it the operator must write the words
 * (#344 B4, finding 17): the default says "after a report", which in a child-safety case would tip
 * the person off.
 *
 * `erase` (for someone's intimate picture shared without consent) is the old way: every device is
 * revoked, and each phone erases what it kept when it next connects. It works on an account that's
 * already suspended, too. It's refused for a minor's-safety report, given or still open about the
 * person: erasing could destroy evidence.
 */
export async function suspendUser(db, userId, { reportId = null, text = "", erase = false } = {}, now = new Date()) {
  const own = checkedText(text, { required: false });
  const user = await userOf(db, userId);
  const again = erase && user.status === "suspended";
  if (user.status !== "active" && !again) throw new ModerationError(409, `already_${user.status}`);
  const report = await reportOf(db, reportId);
  if (erase && (await minorSafetyAround(db, userId, report))) throw new ModerationError(409, "no_erase_minor_safety");
  if (!again && !own && (await heldAround(db, { reportId, userId }, now))) throw new ModerationError(400, "words_needed");
  const live = (await liveDevices(db, userId)).map((d) => d.id);
  if (!again) await db.update(users).set({ status: "suspended", updatedAt: now }).where(and(eq(users.id, userId), eq(users.status, "active")));
  const revoked = erase ? await revokeAllDevices(db, userId) : [];
  const ended = await endLive(live);
  // An erase on an account already suspended keeps its words, unless the operator wrote new ones.
  const notice = !again || own ? await leaveNotice(db, userId, "suspension", own || suspendedWords(), now) : null;
  const action = await logAction(db, { action: again ? "erase" : erase ? "suspend_erase" : "suspend", reportId, userId, now });
  return { userId, action, notice, erased: erase, devices: revoked.length, kept: erase ? 0 : live.length, live: ended, at: now.toISOString() };
}

/**
 * Lifts a suspension: the same phones carry on as the same devices (#352); after an erase, they
 * sign in again.
 */
export async function liftSuspension(db, userId, { reportId = null } = {}, now = new Date()) {
  const user = await userOf(db, userId);
  if (user.status !== "suspended") throw new ModerationError(409, "not_suspended");
  await reportOf(db, reportId);
  await db.update(users).set({ status: "active", updatedAt: now }).where(and(eq(users.id, userId), eq(users.status, "suspended")));
  // Its suspension notice was for sign-in only.
  await db.update(accountNotices).set({ seenAt: now }).where(and(eq(accountNotices.userId, userId), eq(accountNotices.kind, "suspension"), isNull(accountNotices.seenAt)));
  const action = await logAction(db, { action: "unsuspend", reportId, userId, now });
  return { userId, action, at: now.toISOString() };
}

/** Closes a space (gap 3): as if both had left, its 7 days start, and nobody can reopen it. */
export async function closeSpace(db, spaceId, { reportId = null } = {}, now = new Date()) {
  await reportOf(db, reportId);
  const closed = await closeSpaceForModeration(db, spaceId, now);
  if (!closed) throw new ModerationError(409, "not_active");
  const action = await logAction(db, { action: "close_space", reportId, spaceId, now });
  return { spaceId, action, ...closed, at: now.toISOString() };
}

/**
 * Closes an account (gap 3): the person's own deletion (lib/account.js), started by moderation. Its
 * Apple sign-ins are remembered first, scrambled as blocks keep them (#344 B3), so the same Apple
 * account can't start a new one; the sign-in then answers with our words and how to appeal.
 */
export async function closeAccount(db, userId, { reportId = null } = {}, now = new Date()) {
  const user = await userOf(db, userId);
  if (user.status === "deleting") throw new ModerationError(409, "already_deleting");
  await reportOf(db, reportId);
  const apple = await rememberClosedByUs(db, userId, now);
  // A suspended account is closed as itself: deleteAccount reads its space whatever its state.
  const done = await deleteAccount(db, userId, { reason: "moderation", now });
  const action = await logAction(db, { action: "close_account", reportId, userId, now });
  return { userId, action, done: Boolean(done?.done), appleSignIns: apple, at: now.toISOString() };
}

/** Who a notice to everyone reaches: active accounts, and for a breach suspended ones too (finding 7). */
export const everyoneStatuses = (kind) => (kind === "breach" ? ["active", "suspended"] : ["active"]);

/**
 * The one statement that leaves a notice for everyone (lists/111 fix 2): INSERT … SELECT from the
 * accounts, so its parameters (kind, words, time, statuses) don't grow with the number of people
 * (one row of values each passed Postgres's 65,535 at about 16,000 accounts).
 */
export const everyoneNoticeInsert = (db, { kind, text, now }) =>
  db
    .insert(accountNotices)
    .select(
      db
        // Every column, in the table's order (drizzle's rule for INSERT … SELECT).
        .select({
          id: sql`gen_random_uuid()`.as("id"),
          userId: users.id,
          kind: sql`${kind}::text`.as("kind"),
          text: sql`${text}::text`.as("text"),
          createdAt: sql`${now.toISOString()}::timestamptz`.as("created_at"),
          seenAt: sql`null::timestamptz`.as("seen_at"),
        })
        .from(users)
        .where(inArray(users.status, everyoneStatuses(kind))),
    )
    .returning({ userId: accountNotices.userId });

/**
 * One notice for every account (gap 9): a change to the policy or terms, or a breach (which reaches
 * suspended accounts too: their records are in it; they read it at sign-in, routes/auth.js). Each
 * person sees it once. The notices and their log row go in one transaction.
 */
export async function noticeEveryone(db, { kind, text }, now = new Date()) {
  if (!["update", "breach", "info"].includes(kind)) throw new ModerationError(400, "bad_kind");
  const t = checkedText(text);
  const { action, people } = await db.transaction(async (tx) => {
    const rows = await everyoneNoticeInsert(tx, { kind, text: t, now });
    return { action: await logAction(tx, { action: `notice_${kind}`, now }), people: rows.map((r) => r.userId) };
  });
  // Suspended accounts have no push address (their devices were signed out); pushNotice skips them.
  if (people.length) later(pushNotice(db, people, { now }));
  return { action, people: people.length, at: now.toISOString() };
}

// ---------- The person's side (routes/me.js) ----------

/** The notices a person hasn't seen yet, oldest first: { id, kind, text, at }. */
export async function unseenNotices(db, userId) {
  const rows = await db
    .select({ id: accountNotices.id, kind: accountNotices.kind, text: accountNotices.text, createdAt: accountNotices.createdAt })
    .from(accountNotices)
    .where(and(eq(accountNotices.userId, userId), isNull(accountNotices.seenAt), notInArray(accountNotices.kind, ["suspension"])))
    .orderBy(accountNotices.createdAt);
  return rows.map((r) => ({ id: r.id, kind: r.kind, text: r.text, at: r.createdAt.toISOString() }));
}

/** Marks one of a person's notices seen. True when it was theirs. */
export async function noticeSeen(db, userId, id, now = new Date()) {
  const rows = await db
    .update(accountNotices)
    .set({ seenAt: now })
    .where(and(eq(accountNotices.id, id), eq(accountNotices.userId, userId), isNull(accountNotices.seenAt)))
    .returning({ id: accountNotices.id });
  return rows.length > 0;
}

/**
 * The breach notices a suspended person hasn't seen (#344 B4, finding 7), read at sign-in with the
 * suspension's words: [{ kind, text, at }]. They stay unseen, so the app shows them again once the
 * suspension is lifted.
 */
export async function suspendedNotices(db, userId) {
  const rows = await db
    .select({ kind: accountNotices.kind, text: accountNotices.text, createdAt: accountNotices.createdAt })
    .from(accountNotices)
    .where(and(eq(accountNotices.userId, userId), isNull(accountNotices.seenAt), eq(accountNotices.kind, "breach")))
    .orderBy(accountNotices.createdAt);
  return rows.map((r) => ({ kind: r.kind, text: r.text, at: r.createdAt.toISOString() }));
}

/** What a suspended person reads at sign-in: the newest suspension's words. */
export async function suspensionWords(db, userId) {
  const [row] = await db
    .select({ text: accountNotices.text })
    .from(accountNotices)
    .where(and(eq(accountNotices.userId, userId), eq(accountNotices.kind, "suspension")))
    .orderBy(desc(accountNotices.createdAt))
    .limit(1);
  return !row?.text || DEFAULT_SUSPENDED.has(row.text) ? suspendedWords() : row.text;
}

/**
 * The daily job (lists/109 rule 1): an action goes once it is 2 years old **and** its report is
 * gone (an action with no report needs only the 2 years), unless a live legal hold names its
 * report, its person or its space. The daily job purges reports first (runAccountsDaily), so an
 * old action goes the same day its report does. Seen notices go after a year.
 */
export async function pruneModeration(db, now = new Date()) {
  const before = new Date(now.getTime() - ACTION_KEEP_DAYS * DAY);
  const live = await db
    .select({ reportId: legalHolds.reportId, userId: legalHolds.userId, spaceId: legalHolds.spaceId })
    .from(legalHolds)
    .where(isNull(legalHolds.releasedAt));
  const held = (key) => [...new Set(live.map((h) => h[key]).filter(Boolean))];
  const actions = await db
    .delete(moderationActions)
    .where(
      and(
        lt(moderationActions.createdAt, before),
        // Its report must be gone first: a report outlives its action by up to 2 years.
        or(isNull(moderationActions.reportId), notExists(db.select({ one: sql`1` }).from(reports).where(eq(reports.id, moderationActions.reportId)))),
        notNamed(moderationActions.reportId, held("reportId")),
        notNamed(moderationActions.userId, held("userId")),
        notNamed(moderationActions.spaceId, held("spaceId")),
      ),
    )
    .returning({ id: moderationActions.id });
  const notices = await db
    .delete(accountNotices)
    .where(and(isNotNull(accountNotices.seenAt), lt(accountNotices.seenAt, new Date(now.getTime() - SEEN_NOTICE_KEEP_DAYS * DAY))))
    .returning({ id: accountNotices.id });
  return { actions: actions.length, notices: notices.length };
}

// A row whose column is empty, or names nothing a live hold names.
const notNamed = (column, ids) => (ids.length ? or(isNull(column), notInArray(column, ids)) : sql`true`);
