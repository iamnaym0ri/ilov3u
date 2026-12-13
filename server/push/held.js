// Held items reach the partner when their time comes (ENCRYPTION.md §3, "Scheduled and time-locked
// items"): the server withholds a held item's ciphertext until its `visible_at` (already moved past
// the partner's quiet hours when it was stored, lib/delivery.js putItem), and this sends its
// content push then. An item waits here (`push_state = 'waiting'`) once its key message has gone out
// (push/content.js claimForPush).
//
// The same timer sends the planned surprise pushes whose time has come (phase 6c, push/planner.js).
//
// It survives a restart: the sweep runs when the server boots, then on a timer, and also from the
// daily job (routes/jobs.js). Each item is claimed with one compare-and-set (`waiting` -> `sent`),
// so two sweeps (or two instances) never push it twice.
//
// When a scheduled note or a dated letter goes out, its writer's devices hear it too (2l,
// content.js pushDelivered); a jar note's morning doesn't.
//
// The jar (lib/jars.js): the notes released together one morning make one push (the first one's;
// `jars.announced_at`), and the same sweep sends the jar's evening reminder (`jars.reminded_at`).
// An edit that releases a waiting item early ("skip the wait": no `visible_at` any more) goes on the
// next sweep.

import { and, asc, eq, isNull, lte, or } from "drizzle-orm";
import { getDb, schema } from "../db/client.js";
import { forSpace } from "../db/space.js";
import { pushDelivered, pushItem } from "./content.js";
import { errorLabel } from "../lib/logSafe.js";
import { announceRelease, isJarNote, remindJars } from "../lib/jars.js";
import { sendDuePlannedPushes } from "./planner.js";

const { sealedItems, spaces } = schema;
export const HELD_SWEEP_MS = 30_000;
const PAGE = 100;

/** One space's due items, pushed. `db` is the space's handle. */
export async function pushDueItems(db, now = new Date()) {
  const due = await db
    .select({ id: sealedItems.id, visibleAt: sealedItems.visibleAt })
    .from(sealedItems)
    .where(and(eq(sealedItems.pushState, "waiting"), or(isNull(sealedItems.visibleAt), lte(sealedItems.visibleAt, now)), isNull(sealedItems.deletedAt)))
    .orderBy(asc(sealedItems.visibleAt))
    .limit(PAGE);
  const pushed = [];
  for (const item of due) {
    const { id } = item;
    const claimed = await db
      .update(sealedItems)
      .set({ pushState: "sent" })
      .where(and(eq(sealedItems.id, id), eq(sealedItems.pushState, "waiting")))
      .returning({ id: sealedItems.id });
    if (!claimed.length) continue;
    // A jar note whose release another note already announced stays quiet.
    if (!(await announceRelease(db, item, now))) {
      pushed.push({ id, skipped: "announced" });
      continue;
    }
    const result = await pushItem(db, { itemId: id, now }).catch((error) => ({ error: error.name }));
    // 2l: a scheduled note or a dated letter that waited for its time: its writer hears it went.
    // (A jar note's morning, or an item released early by its writer, tells no one but the partner.)
    const delivered = item.visibleAt && !(await isJarNote(db, id)) ? await pushDelivered(db, { itemId: id, now }).catch((error) => ({ error: error.name })) : null;
    pushed.push({ id, ...result, ...(delivered ? { delivered } : {}) });
  }
  return pushed;
}

/** One space's jar reminders (lib/jars.js remindJars), each a content push of an undrawn note. */
export async function remindDueJars(db, now = new Date()) {
  return remindJars(db, { now, push: (space, { itemId }) => pushItem(space, { itemId, now }).catch((error) => ({ error: error.name })) });
}

/** Every active space's due items. */
export async function sweepHeldItems(now = new Date()) {
  const raw = await getDb();
  const rows = await raw.select({ id: spaces.id }).from(spaces).where(eq(spaces.status, "active"));
  const out = [];
  for (const row of rows) {
    const db = forSpace(raw, row.id);
    out.push(...(await pushDueItems(db, now)));
    out.push(...(await remindDueJars(db, now)).map((r) => ({ id: r.itemId, reminder: true })));
    // Surprise pushes whose time came (phase 6c, push/planner.js), on the same timer.
    out.push(...(await sendDuePlannedPushes(db, { now }).catch(() => [])).filter((r) => !r.skipped).map((r) => ({ id: r.id, planned: true })));
  }
  return out;
}

let timer = null;
let running = null;

/**
 * Starts the sweep: once now (whatever came due while the server was down), then every
 * `intervalMs`. Returns a stop function. A sweep that is still running is never started twice.
 */
export function startHeldPushes({ intervalMs = HELD_SWEEP_MS, onError = (error) => console.error("[held-pushes]", errorLabel(error)) } = {}) {
  const tick = () => {
    if (running) return running;
    running = sweepHeldItems()
      .catch(onError)
      .finally(() => {
        running = null;
      });
    return running;
  };
  stopHeldPushes();
  const first = tick();
  timer = setInterval(tick, intervalMs);
  timer.unref?.();
  return { first, stop: stopHeldPushes };
}

export function stopHeldPushes() {
  if (timer) clearInterval(timer);
  timer = null;
}
