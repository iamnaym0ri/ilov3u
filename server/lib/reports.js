// Reports (ACCOUNTS.md section 6, owner's call of 8 Dec): sealed on the reporter's phone to the
// moderation public key in config (MODERATION_PUBLIC_KEY), stored here unreadable, and opened by
// the owner on the laptop with scripts/moderation/. While no key is configured, reporting answers
// "not available yet". 20 reports a day per person.
//
// A report's files (phase 6a): for each reported item that carries files, the reporter's phone opens
// each file, seals it again under a key of its own (the same chunked format), and uploads it first:
// POST /reports/files { size } gives an id and an upload link for `reports/<id>`. The new keys go
// only inside the sealed report; POST /reports names the uploads (`files`), which then belong to the
// report. The server can't open them. Uploads no report names within a day are swept.

import { and, count, eq, gte, inArray, isNotNull, isNull, lt } from "drizzle-orm";
import { schema } from "../db/client.js";
import { env } from "../env.js";
import { errorLabel } from "./logSafe.js";
import { sharedASpace } from "./spaceLife.js";
import { alertNewReport } from "./reportAlert.js";
import { LINK_SECONDS, OBJECT_MAX_BYTES, isObjectId, newObjectId, reportPath, storage } from "./storage.js";

export const REPORTS_PER_DAY = 20;
export const REASONS = ["harassment", "threats", "non_consensual", "minor_safety", "spam", "other"];
const SEALED_MIN = 1 + 32 + 12 + 16;
// Reports carry opened content (photos too): up to 12 MiB sealed.
export const SEALED_MAX = 12 * 1024 * 1024;
/** The most files one report names, and the most report uploads one person may start in a day. */
export const REPORT_FILES_MAX = 20;
/** The most items one report can name (routes/safety.js; the app's src/lib/reportItems.js REPORT_ITEMS_MAX). */
export const REPORT_ITEMS_MAX = 50;
export const REPORT_UPLOADS_PER_DAY = 60;
/** A report upload no report names within this long is swept. */
export const REPORT_UPLOAD_HOURS = 24;

export class ReportError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

/** The key the phone seals to: { available, publicKey }. */
export const moderationKey = () => (env.moderationPublicKey ? { available: true, publicKey: env.moderationPublicKey } : { available: false, publicKey: null });

const dayBefore = (now) => new Date(now.getTime() - 86_400_000);

/** Starts the upload of one reported file (`size` sealed bytes): its id and a short upload link. */
export async function createReportUpload(db, me, { size }, { origin }, now = new Date()) {
  if (!env.moderationPublicKey) throw new ReportError(503, "reports_unavailable");
  if (!Number.isInteger(size) || size < 17 || size > OBJECT_MAX_BYTES) throw new ReportError(413, "too_big");
  const [{ today }] = await db
    .select({ today: count() })
    .from(schema.reportFiles)
    .where(and(eq(schema.reportFiles.uploaderId, me.userId), gte(schema.reportFiles.createdAt, dayBefore(now))));
  if (today >= REPORT_UPLOADS_PER_DAY) throw new ReportError(429, "rate_limited");
  const id = newObjectId();
  await db.insert(schema.reportFiles).values({ id, uploaderId: me.userId, size, createdAt: now });
  const upload = await storage().signUpload(reportPath(id), { bytes: size, origin, seconds: LINK_SECONDS });
  return { id, upload };
}

/** The report's files, checked inside its transaction: each one `me`'s, unnamed, stored and no bigger than declared. */
async function claimFiles(tx, me, reportId, ids, now) {
  if (!ids.length) return;
  if (ids.length > REPORT_FILES_MAX || ids.some((id) => !isObjectId(id)) || new Set(ids).size !== ids.length) throw new ReportError(400, "bad_files");
  const rows = await tx.select().from(schema.reportFiles).where(inArray(schema.reportFiles.id, ids));
  if (rows.length !== ids.length) throw new ReportError(400, "bad_files");
  for (const row of rows) {
    if (row.uploaderId !== me.userId || row.reportId || row.createdAt < new Date(now.getTime() - REPORT_UPLOAD_HOURS * 3_600_000)) throw new ReportError(400, "bad_files");
    const stored = await storage().stat(reportPath(row.id));
    if (!stored || stored.size > row.size) throw new ReportError(400, "bad_files");
  }
  // Another report naming the same upload at the same moment: only one of them gets it.
  const claimed = await tx
    .update(schema.reportFiles)
    .set({ reportId })
    .where(and(inArray(schema.reportFiles.id, ids), isNull(schema.reportFiles.reportId)))
    .returning({ id: schema.reportFiles.id });
  if (claimed.length !== ids.length) throw new ReportError(400, "bad_files");
}

/** The daily job: report uploads no report named within a day, removed from the store and then here. */
export async function sweepReportUploads(db, now = new Date()) {
  const stale = await db
    .select({ id: schema.reportFiles.id })
    .from(schema.reportFiles)
    .where(and(isNull(schema.reportFiles.reportId), lt(schema.reportFiles.createdAt, new Date(now.getTime() - REPORT_UPLOAD_HOURS * 3_600_000))));
  if (!stale.length) return 0;
  const ids = stale.map((r) => r.id);
  try {
    await storage().remove(ids.map(reportPath));
  } catch (error) {
    console.warn("[reports] removing unnamed uploads failed, kept for tomorrow", errorLabel(error));
    return 0;
  }
  await db.delete(schema.reportFiles).where(and(inArray(schema.reportFiles.id, ids), isNull(schema.reportFiles.reportId)));
  return ids.length;
}

/** Stores a sealed report about someone the reporter shares (or shared) a space with. */
export async function fileReport(db, me, { reportedId, reason, itemIds = [], files = [], sealed }, now = new Date()) {
  if (!env.moderationPublicKey) throw new ReportError(503, "reports_unavailable");
  if (!(await sharedASpace(db, me.userId, reportedId))) throw new ReportError(404, "not_found");
  const bytes = Buffer.from(sealed, "base64");
  if (bytes.length < SEALED_MIN || bytes.length > SEALED_MAX || bytes[0] !== 1) throw new ReportError(400, "bad_report");
  const [{ today }] = await db
    .select({ today: count() })
    .from(schema.reports)
    .where(and(eq(schema.reports.reporterId, me.userId), gte(schema.reports.createdAt, new Date(now.getTime() - 86_400_000))));
  if (today >= REPORTS_PER_DAY) throw new ReportError(429, "rate_limited");
  const filed = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(schema.reports)
      .values({ reporterId: me.userId, reportedId, spaceId: me.spaceId ?? null, reason, itemIds, sealed: bytes.toString("base64"), createdAt: now })
      .returning({ id: schema.reports.id });
    await claimFiles(tx, me, row.id, files, now);
    return { id: row.id, files: files.length };
  });
  // The owner's alert (phase 6b, lib/reportAlert.js): after the report is stored, never holding it up.
  alertNewReport(db, reason).catch(() => {});
  return filed;
}

// ---------- Moderation (phase 6d, QC6 F7 and F8; routes/admin.js, scripts/moderation/) ----------

/** How long a closed report is kept (the privacy policy: 2 years after we close the case). */
export const REPORT_KEEP_DAYS = 730;
/** How long a report file's download link lasts. */
export const REPORT_LINK_SECONDS = 5 * 60;

/**
 * Short download links for a report's files (QC6 F7), for the moderation tool on the laptop: the
 * ops route mints them here, so the storage's service-role key never leaves the server. The files
 * are still sealed under keys only the sealed report carries. Answers null for an unknown report.
 */
export async function reportFileLinks(db, reportId, { origin, seconds = REPORT_LINK_SECONDS } = {}) {
  const [report] = await db.select({ id: schema.reports.id }).from(schema.reports).where(eq(schema.reports.id, reportId));
  if (!report) return null;
  const rows = await db
    .select({ id: schema.reportFiles.id, size: schema.reportFiles.size, createdAt: schema.reportFiles.createdAt })
    .from(schema.reportFiles)
    .where(eq(schema.reportFiles.reportId, reportId))
    .orderBy(schema.reportFiles.createdAt, schema.reportFiles.id);
  const files = [];
  for (const row of rows) {
    if (!isObjectId(row.id)) continue;
    const link = await storage().signDownload(reportPath(row.id), { origin, seconds });
    files.push({ id: row.id, size: Number(row.size), url: link.url, expiresIn: seconds });
  }
  return { reportId, files };
}

/** Closes a report (QC6 F8): its 2 years start now. Closing again keeps the first date. */
export async function closeReport(db, reportId, now = new Date()) {
  const [report] = await db.select({ id: schema.reports.id, closedAt: schema.reports.closedAt }).from(schema.reports).where(eq(schema.reports.id, reportId));
  if (!report) return null;
  if (report.closedAt) return { reportId, closedAt: report.closedAt.toISOString(), already: true };
  await db.update(schema.reports).set({ status: "closed", closedAt: now }).where(and(eq(schema.reports.id, reportId), isNull(schema.reports.closedAt)));
  return { reportId, closedAt: now.toISOString(), already: false };
}

/**
 * The daily job (QC6 F8): reports closed more than 2 years ago go with their files' rows and stored
 * objects, unless a legal hold that isn't released names them. A store that refuses keeps the
 * report for tomorrow. Returns how many went.
 */
export async function purgeClosedReports(db, now = new Date()) {
  const before = new Date(now.getTime() - REPORT_KEEP_DAYS * 86_400_000);
  const due = await db
    .select({ id: schema.reports.id })
    .from(schema.reports)
    .where(and(isNotNull(schema.reports.closedAt), lt(schema.reports.closedAt, before)));
  if (!due.length) return 0;
  const held = new Set(
    (await db
      .select({ reportId: schema.legalHolds.reportId })
      .from(schema.legalHolds)
      .where(and(isNull(schema.legalHolds.releasedAt), inArray(schema.legalHolds.reportId, due.map((r) => r.id)))))
      .map((r) => r.reportId),
  );
  let purged = 0;
  for (const { id } of due.filter((r) => !held.has(r.id))) {
    const files = await db.select({ id: schema.reportFiles.id }).from(schema.reportFiles).where(eq(schema.reportFiles.reportId, id));
    try {
      if (files.length) await storage().remove(files.map((f) => reportPath(f.id)));
    } catch (error) {
      console.warn("[reports] removing a closed report's files failed, kept for tomorrow", errorLabel(error));
      continue;
    }
    await db.delete(schema.reportFiles).where(eq(schema.reportFiles.reportId, id));
    await db.delete(schema.reports).where(eq(schema.reports.id, id));
    purged += 1;
  }
  return purged;
}
