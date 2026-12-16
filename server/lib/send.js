// Sending and catching up in one request each (request 470; docs/design/ENCRYPTION.md section 2,
// "The fast way"). What a phone did in five requests for one message, and four for every catch-up:
//
//   sendItem     stores an item version, hands its key message to the other devices and claims its
//                push, all or nothing. Asked again with the same version and commitment (the answer
//                was lost on the way), it changes nothing and says so: never twice, never only half.
//   removeItem   an author's delete and its message, the same way.
//   catchUp      forgets the inbox entries the phone has read, keeps its key backups, and answers
//                with the inbox, the item changes, the key package count and the account keys.
//
// The rules are lib/delivery.js's own (who may write what, one order per space, held items, view
// once); this file only does them in one trip to the database (db/oneTrip.js). An item with files
// goes the longer way, in an ordinary transaction, since its uploads are checked at the storage.
//
// What the live event carries (`liveOf`): each other device's own inbox number and the one before
// it, and the change number and the one before it. A phone that has the one before takes it as it
// is; a phone that doesn't fetches what it missed (the core's `handle_live`).
import { getDb } from "../db/client.js";
import { iso, joined, oneTrip, stmt } from "../db/oneTrip.js";
import { DeliveryError, INBOX_DAYS, ONE_TIME_KEY_PACKAGES, SEQ_LOCK, checkWrite, deliverIn, itemView, putItemIn, seqTransaction } from "./delivery.js";
import { removeObjects } from "./mediaObjects.js";

export const PAGE = 200;

const lock = (spaceId) => stmt`select pg_advisory_xact_lock(${SEQ_LOCK}, hashtext(${spaceId}))`;
const num = (value) => Number(value ?? 0);

/** The people and devices a message goes to: every other live, certified device in the space. */
const others = (spaceId, deviceId) => stmt`devices d join space_members m on m.user_id = d.user_id and m.space_id = ${spaceId} and m.left_at is null
  where d.revoked_at is null and d.mls_certificate is not null and d.id <> ${deviceId}`;

/** Puts `message` in their inboxes when `when` holds: [{ device_id, seq, after }]. */
const relay = (spaceId, deviceId, message, when) => stmt`insert into mls_inbox (space_id, device_id, kind, body)
  select ${spaceId}::uuid, d.id, 'message', ${message} from ${others(spaceId, deviceId)} and ${when}
  order by d.created_at, d.id
  returning device_id, seq, (select coalesce(max(p.seq), 0) from mls_inbox p where p.space_id = ${spaceId} and p.device_id = mls_inbox.device_id) as after`;

const numbersOf = (rows) => Object.fromEntries(rows.map((row) => [row.device_id, [num(row.seq), num(row.after)]]));

/**
 * `item`: { id, version, ciphertext, commitment, paddedSize, visibleAt?, viewOnce?, media? };
 * `message`: the sealed MLS message with its key; `push`: a new item whose partner is told;
 * `backup`: this person's own wrapped key record. Resolves with { result, live, push }: `live` is
 * null when nothing new happened, `push` true when the content push should go now.
 */
export async function sendItem(db, me, deviceId, { item, message, push = false, backup = null }) {
  if (item.media?.length) return sendWithFiles(db, me, deviceId, { item, message, push, backup });
  const S = db.spaceId;
  const { id, version, commitment } = item;
  const visibleAt = item.visibleAt ? new Date(item.visibleAt) : null;
  const viewOnce = Boolean(item.viewOnce);
  // Stored by this very statement: `now()` is the transaction's own start.
  const storedNow = stmt`exists (select 1 from sealed_items where sealed_items.space_id = ${S} and sealed_items.id = ${id} and sealed_items.version = ${version}
      and sealed_items.commitment = ${commitment} and sealed_items.updated_at = now())`;
  const [, before, stored, dropped, told] = await oneTrip(await getDb(), [
    lock(S),
    stmt`select version, author_user_id, commitment, deleted_at is not null as deleted, viewed_at is not null as viewed, seq from sealed_items where space_id = ${S} and id = ${id}`,
    stmt`insert into sealed_items (space_id, id, version, author_user_id, author_device_id, padded_size, ciphertext, commitment, visible_at, view_once, push_state)
      values (${S}, ${id}, ${version}, ${me.userId}, ${deviceId}, ${item.paddedSize}, ${item.ciphertext}, ${commitment}, ${visibleAt}, ${viewOnce},
        ${push ? stmt`case when ${visibleAt}::timestamptz > now() then 'waiting' else 'sent' end` : null})
      on conflict (space_id, id) do update set version = excluded.version, author_device_id = excluded.author_device_id, padded_size = excluded.padded_size,
        ciphertext = excluded.ciphertext, commitment = excluded.commitment, visible_at = excluded.visible_at, view_once = excluded.view_once, viewed_at = null,
        updated_at = now(), seq = nextval(pg_get_serial_sequence('sealed_items', 'seq'))
      where sealed_items.space_id = ${S} and sealed_items.author_user_id = ${me.userId} and sealed_items.deleted_at is null
        and sealed_items.version < excluded.version and ${!me.extension}
      returning seq, ${iso("created_at")} as created_at, ${iso("updated_at")} as updated_at, push_state,
        (select coalesce(max(p.seq), 0) from sealed_items p where p.space_id = ${S}) as after`,
    // Files an earlier version named and this one doesn't (it names none).
    stmt`update media_objects set item_id = null, removing_at = now() where media_objects.space_id = ${S} and media_objects.item_id = ${id} and ${storedNow} returning id`,
    relay(S, deviceId, message, storedNow),
    ...(backup && !viewOnce ? [keepBackups(S, me, [{ id, version, record: backup }])] : []),
  ]);
  if (dropped.length) await removeObjects(db, dropped.map((row) => row.id));
  const [now] = stored;
  if (!now) {
    const [old] = before;
    // The same version again: it was stored, and its message went, the first time.
    if (old && old.author_user_id === me.userId && !old.deleted && num(old.version) === version && old.commitment === commitment) {
      return { result: { id, version, seq: num(old.seq), again: true }, live: null, push: false };
    }
    checkWrite(old && { deletedAt: old.deleted, authorUserId: old.author_user_id, version: num(old.version) }, me, version);
    throw new DeliveryError(409, "stale_version", { version: num(old?.version) });
  }
  const held = Boolean(visibleAt && visibleAt > new Date());
  const view = {
    id, version, author: { userId: me.userId, deviceId }, createdAt: now.created_at, updatedAt: now.updated_at,
    visibleAt: visibleAt?.toISOString() ?? null, viewOnce, seq: num(now.seq),
  };
  return {
    result: { id, version, seq: num(now.seq), after: num(now.after), created: !before.length },
    live: { to: numbersOf(told), change: [num(now.seq), num(now.after)], message, held, view, ciphertext: item.ciphertext, commitment },
    push: push && !before.length && !held,
  };
}

/** The longer way, for an item that names files (lib/mediaObjects.js checks each at the storage). */
async function sendWithFiles(db, me, deviceId, { item, message, push, backup }) {
  const out = await seqTransaction(db, async (tx) => {
    const stored = await putItemIn(tx, me, deviceId, item.id, item, { push });
    if (stored.again) return stored;
    return { ...stored, to: await deliverIn(tx, deviceId, message) };
  });
  if (out.again) return { result: { id: item.id, version: item.version, seq: num(out.row.seq), again: true }, live: null, push: false };
  if (backup && !item.viewOnce) await oneTrip(await getDb(), [keepBackups(db.spaceId, me, [{ id: item.id, version: item.version, record: backup }])]);
  await removeObjects(db, out.dropped);
  const { row } = out;
  const held = Boolean(row.visibleAt && row.visibleAt > new Date());
  const { paddedSize: _size, ciphertext: _ct, commitment: _cm, ...view } = itemView(row, me); // eslint-disable-line no-unused-vars
  return {
    result: { id: item.id, version: item.version, seq: num(row.seq), after: out.after, created: out.created },
    live: { to: out.to, change: [num(row.seq), out.after], message, held, view, ciphertext: item.ciphertext, commitment: item.commitment },
    push: push && out.created && !held,
  };
}

/** An author's delete, with the message that tells the other devices: one tombstone, once. */
export async function removeItem(db, me, deviceId, { id, message }) {
  const S = db.spaceId;
  const goneNow = stmt`exists (select 1 from sealed_items where sealed_items.space_id = ${S} and sealed_items.id = ${id} and sealed_items.deleted_at = now())`;
  const [, before, gone, files, , , told] = await oneTrip(await getDb(), [
    lock(S),
    stmt`select author_user_id, deleted_at is not null as deleted, seq from sealed_items where space_id = ${S} and id = ${id}`,
    stmt`update sealed_items set ciphertext = null, commitment = null, padded_size = null, visible_at = null, deleted_at = now(), updated_at = now(),
        seq = nextval(pg_get_serial_sequence('sealed_items', 'seq'))
      where space_id = ${S} and id = ${id} and author_user_id = ${me.userId} and deleted_at is null
      returning seq, ${iso("deleted_at")} as deleted_at, (select coalesce(max(p.seq), 0) from sealed_items p where p.space_id = ${S}) as after`,
    stmt`update media_objects set item_id = null, removing_at = now() where media_objects.space_id = ${S} and media_objects.item_id = ${id} and ${goneNow} returning id`,
    stmt`delete from key_backups where key_backups.space_id = ${S} and key_backups.item_id = ${id} and ${goneNow}`,
    // A jar note leaves the jar (lib/jars.js): nothing of it stays.
    stmt`delete from jar_pulls where jar_pulls.space_id = ${S} and jar_pulls.item_id = ${id} and ${goneNow}`,
    relay(S, deviceId, message, goneNow),
  ]);
  if (files.length) await removeObjects(db, files.map((row) => row.id));
  const [old] = before;
  // Never stored (deleted on the phone before it went), or deleted before: nothing left to do.
  if (!old) return { result: { id, missing: true }, live: null };
  if (old.author_user_id !== me.userId) throw new DeliveryError(403, "not_author");
  const [now] = gone;
  if (!now) return { result: { id, seq: num(old.seq), again: true }, live: null };
  return {
    result: { id, seq: num(now.seq), after: num(now.after) },
    live: { to: numbersOf(told), change: [num(now.seq), num(now.after)], message, held: false, view: { id, deleted: true, deletedAt: now.deleted_at, seq: num(now.seq) } },
  };
}

/** Wrapped key records, each only for the item version that's there now; view-once items never. */
const keepBackups = (S, me, records) => stmt`insert into key_backups (space_id, user_id, item_id, version, record)
  select ${S}::uuid, ${me.userId}::uuid, b.id::uuid, b.version, b.record from (values ${joined(records.map((r) => stmt`(${r.id}, ${r.version}, ${r.record})`))}) as b(id, version, record)
    join sealed_items on sealed_items.space_id = ${S} and sealed_items.id = b.id::uuid and sealed_items.version = b.version
      and not sealed_items.view_once and sealed_items.deleted_at is null and sealed_items.viewed_at is null
  on conflict (space_id, user_id, item_id) do update set version = excluded.version, record = excluded.record, created_at = now()
  where key_backups.space_id = ${S}`;

/**
 * The one request of opening the app, coming back and catching a gap: what the phone has read goes
 * (`acks`), its key backups are kept, and it hears everything after its own numbers. `since` null
 * (not in a group yet): no items. The epoch is read before the inbox, as lib/delivery.js readInbox
 * does, and for its reason.
 */
export async function catchUp(db, me, deviceId, { since = null, acks = [], backups = [] }) {
  const S = db.spaceId;
  const latest = new Map(backups.map((b) => [b.id, b]));
  const people = [me.userId, me.partnerId].filter(Boolean);
  const [, , , space, inbox, changes, packages, keys] = await oneTrip(await getDb(), [
    acks.length ? stmt`delete from mls_inbox where space_id = ${S} and device_id = ${deviceId} and seq in (${acks})` : stmt`select 1`,
    latest.size ? keepBackups(S, me, [...latest.values()]) : stmt`select 1`,
    stmt`delete from mls_inbox where space_id = ${S} and created_at < now() - make_interval(days => ${INBOX_DAYS})`,
    stmt`select epoch from spaces where id = ${S}`,
    stmt`select seq, kind, body, ${iso("created_at")} as at from mls_inbox where space_id = ${S} and device_id = ${deviceId} order by seq limit ${PAGE + 1}`,
    since == null
      ? stmt`select 1 where false`
      : stmt`select id, version, author_user_id, author_device_id, ${iso("created_at")} as created_at, ${iso("updated_at")} as updated_at, padded_size, ciphertext, commitment,
          ${iso("visible_at")} as visible_at, view_once, ${iso("viewed_at")} as viewed_at, ${iso("deleted_at")} as deleted_at, seq
        from sealed_items where space_id = ${S} and seq > ${since} order by seq limit ${PAGE + 1}`,
    stmt`select count(*)::int as count from key_packages where device_id = ${deviceId} and not last_resort`,
    stmt`select id, account_key from users where id in (${people})`,
  ]);
  const now = new Date();
  const items = changes.slice(0, PAGE).map((row) => itemView(fromRow(row), me, now));
  return {
    inbox: { messages: inbox.slice(0, PAGE).map((row) => ({ seq: num(row.seq), kind: row.kind, body: row.body, at: row.at })), more: inbox.length > PAGE, epoch: num(space[0]?.epoch) },
    changes: since == null ? null : { items, cursor: items.length ? items.at(-1).seq : since, more: changes.length > PAGE },
    keyPackages: Math.min(num(packages[0]?.count), ONE_TIME_KEY_PACKAGES),
    space: { spaceId: S, me: me.userId, partner: me.partnerId ?? null, accountKeys: Object.fromEntries(keys.map((k) => [k.id, k.account_key ?? null])) },
  };
}

const date = (text) => (text ? new Date(text) : null);
const fromRow = (row) => ({
  id: row.id, version: num(row.version), authorUserId: row.author_user_id, authorDeviceId: row.author_device_id, createdAt: date(row.created_at), updatedAt: date(row.updated_at),
  paddedSize: row.padded_size, ciphertext: row.ciphertext, commitment: row.commitment, visibleAt: date(row.visible_at), viewOnce: row.view_once,
  viewedAt: date(row.viewed_at), deletedAt: date(row.deleted_at), seq: num(row.seq),
});

/** The most one live event may carry (Ably refuses a message over 64 KB). */
export const LIVE_MAX = 48 * 1024;

/**
 * The live event for a send or a delete: the numbers always, and with `sealed` the sealed message
 * itself with the server's record of the item (who wrote it, its times), so the phone needs no
 * request at all. An item too big for its message (`inline` false) brings its ciphertext while the
 * whole fits. A held item's event has no item: the writer's other devices fetch it.
 */
export function liveOf(deviceId, live, { sealed = false, inline = true } = {}) {
  const base = { v: 1, from: deviceId, to: live.to, change: live.change };
  if (!sealed || live.held) return base;
  const item = inline || !live.ciphertext ? live.view : { ...live.view, ciphertext: live.ciphertext, commitment: live.commitment };
  const full = { ...base, message: live.message, item };
  return JSON.stringify(full).length <= LIVE_MAX ? full : base;
}
