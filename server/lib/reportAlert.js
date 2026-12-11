// The owner's new-report alert (phase 6b; docs/deploy.md, "Moderation"). When a report arrives, the
// server posts one plain line to REPORT_ALERT_URL: an ntfy topic of the owner's (https://ntfy.sh/
// <a long random topic name>, or their own ntfy server), which the ntfy app on their phone shows as
// a notification. No email (decision A2).
//
// The line names the reason and how many reports are open, and nothing else: no ids, no names, no
// content (the report itself is sealed to the moderation key and only the laptop opens it). A
// child-safety report is sent as urgent. Sending never holds up or fails the report: it is tried
// once, with a short timeout, after the report is stored.

import { count, eq } from "drizzle-orm";
import { schema } from "../db/client.js";
import { env } from "../env.js";
import { errorLabel } from "./logSafe.js";

const LABELS = { harassment: "harassment", threats: "threats", non_consensual: "non-consensual content", minor_safety: "a minor's safety", spam: "spam", other: "something else" };

/** What the alert says: { title, body, priority }. */
export function alertLine(reason, open) {
  const urgent = reason === "minor_safety";
  return {
    title: urgent ? "ilov3u: urgent report" : "ilov3u: new report",
    body: `A new report is waiting (${LABELS[reason] ?? "something else"}). Open reports: ${open}.`,
    priority: urgent ? "urgent" : "default",
  };
}

/** Sends the alert for a report just stored (never throws). `send` is the tests' fetch. */
export async function alertNewReport(db, reason, { url = env.reportAlertUrl, send = globalThis.fetch } = {}) {
  if (!url) return { sent: false };
  try {
    const [{ open }] = await db.select({ open: count() }).from(schema.reports).where(eq(schema.reports.status, "open"));
    const line = alertLine(reason, open);
    const response = await send(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain; charset=utf-8", Title: line.title, Priority: line.priority, Tags: "ilov3u" },
      body: line.body,
      signal: AbortSignal.timeout(5000),
    });
    return { sent: response.ok, status: response.status };
  } catch (error) {
    console.warn("[reports] the alert didn't go", errorLabel(error));
    return { sent: false };
  }
}
