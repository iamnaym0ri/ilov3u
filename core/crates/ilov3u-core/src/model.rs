//! What the engine keeps in the store (every value sealed by `ilov3u-store`) and what travels:
//! the outbox of HTTP requests, the MLS application messages between devices, and the records of
//! opened items. ENCRYPTION.md Appendix B describes the wire formats.

use serde::{Deserialize, Serialize};

use crate::b64::Bytes;

/// Who this device is. Stored once the account is known; the device once it is certified.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Identity {
    pub account_id: String,
    pub account_key: Bytes,
    #[serde(default)]
    pub device_id: Option<String>,
    #[serde(default)]
    pub certificate: Option<Bytes>,
}

/// The partner's account, pinned at pairing (or learned from the group's certificates).
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Partner {
    pub account_id: String,
    pub account_key: Bytes,
}

/// The partner's device that committed this device's restore (the Welcome's sender): the only
/// one whose `Keys` messages a restored device takes (QC F2).
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Restorer {
    pub account_id: String,
    pub account_key: Bytes,
    pub device_id: String,
}

/// This device's view of its space.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct SpaceMeta {
    /// The server's space id (part of every item's additional data).
    #[serde(default)]
    pub space_id: Option<String>,
    /// The MLS group, once joined.
    #[serde(default)]
    pub group_id: Option<Bytes>,
    /// The two account keys the device pinned (seat a, seat b).
    #[serde(default)]
    pub accounts: Option<(Bytes, Bytes)>,
    #[serde(default)]
    pub partner: Option<Partner>,
    /// This person checked the partner's safety code.
    #[serde(default)]
    pub verified: bool,
    /// The partner checked this person's.
    #[serde(default)]
    pub verified_by_partner: bool,
    /// This device was removed from the group (or revoked by the server).
    #[serde(default)]
    pub removed: bool,
    /// The space was closed (left, by either person): read-only here, its group state gone. What
    /// was opened stays; a reopen founds a new group.
    #[serde(default)]
    pub closed: bool,
    /// The last inbox entry processed (a push and the inbox can carry the same one).
    #[serde(default)]
    pub last_seq: u64,
    /// The item changes cursor.
    #[serde(default)]
    pub items_cursor: u64,
    /// The partner's account key changed (they started over, ENCRYPTION.md §4): the new key, not
    /// yet in the group. The safety code shows it; once it is checked this device can help restore.
    #[serde(default)]
    pub pending_partner_key: Option<Bytes>,
    /// The safety code changed and hasn't been checked again: the app shows a banner.
    #[serde(default)]
    pub safety_changed: bool,
    /// This device started over without the recovery key and waits for the partner's help.
    #[serde(default)]
    pub restoring: bool,
    /// Restored by the partner and still taking the history's keys: the device that committed the
    /// restore. Its `Keys` messages are taken until it says `Verified`; nobody else's ever are.
    #[serde(default)]
    pub restored_by: Option<Restorer>,
    /// The recovery join found a partner key other than the one this person had checked (the
    /// vault's pin was verified): nothing new is sent until they check the safety code again (QC F6).
    #[serde(default)]
    pub sends_held: bool,
    /// Self-heal (phase 6a, ENCRYPTION.md §12.3). When this device last read its inbox to the end.
    #[serde(default)]
    pub inbox_read_at: i64,
    /// When this device last found itself on the space's epoch (the inbox read to the end): what
    /// it may have missed since is asked for again after a rejoin.
    #[serde(default)]
    pub in_step_at: i64,
    /// This device can't follow the group any more (a message from an epoch it never reached, or
    /// offline past the inbox's 30 days): it rejoins once the inbox is read to the end.
    #[serde(default)]
    pub heal_due: bool,
    /// A rejoin is under way (the GroupInfo asked for, or the external commit sent).
    #[serde(default)]
    pub healing: bool,
    /// The last rejoin that failed (a refused group): the next try waits an hour.
    #[serde(default)]
    pub heal_failed_at: i64,
    /// How many times this device has rejoined its space as itself.
    #[serde(default)]
    pub heals: u32,
    /// A rejoin's key backup is still to read (it needs the backup key: the app, not an extension).
    #[serde(default)]
    pub heal_backups: bool,
    /// Devices removed for being away (phase 6c, ENCRYPTION.md §12.4: no new leaf for 30 days), by
    /// any member's commit. When one rejoins as itself (self-heal), it's the same device coming
    /// back: no "a device joined" notice. "Itself" means the same signature key too (QC6 F1).
    #[serde(default)]
    pub away_gone: Vec<KnownDevice>,
    /// The group's members when this device last started a rejoin (QC6 F4): the rejoin skips the
    /// epochs in between, so once it is accepted every device that joined or left meanwhile is
    /// noted from the difference. Empty when no rejoin is under way.
    #[serde(default)]
    pub heal_members: Vec<KnownDevice>,
    /// When this device last put a fresh leaf of its own in the group (phase 6b, ENCRYPTION.md §2):
    /// its join, or any commit of its own (each one updates its leaf). A week later it commits an
    /// Update. 0 before it is first in a group.
    #[serde(default)]
    pub leaf_at: i64,
    /// This device looked once for items whose key never reached it (request 565, [`Purpose::Look`]).
    /// False after a recovery join, and on a device that joined before there was such a look; a
    /// device that founded the group or came by a Welcome has nothing to look for.
    #[serde(default)]
    pub looked: bool,
}

/// An item the server holds at a version this device has no key for (request 565).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Missing {
    pub id: String,
    pub version: u32,
    /// When it last changed (the server's clock, Unix seconds).
    pub changed: i64,
}

/// A device as the group knew it (QC6 F1/F4): its account, id and MLS signature key. A device
/// with the same id under a new key is another device.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct KnownDevice {
    /// Its account.
    pub account_id: String,
    /// Its account key.
    pub account_key: Bytes,
    /// The device.
    pub device_id: String,
    /// Its MLS signature key.
    pub device_key: Bytes,
}

impl KnownDevice {
    /// The device a group member is.
    pub fn of(m: &ilov3u_mls::Member) -> Self {
        KnownDevice {
            account_id: m.account_id.clone(),
            account_key: Bytes(m.account_key.to_vec()),
            device_id: m.device_id.clone(),
            device_key: Bytes(m.device_key.to_vec()),
        }
    }

    /// Whether a member is this device: the same account key, id and signature key.
    pub fn is(&self, m: &ilov3u_mls::Member) -> bool {
        self.account_key.0 == m.account_key && self.device_id == m.device_id && self.device_key.0 == m.device_key
    }
}

/// What a finished request does next. Kept with the request, so a restart carries on.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "p", rename_all = "snake_case")]
pub enum Purpose {
    /// Nothing follows (registration, uploads, acks, deletes).
    Plain,
    /// An item's key message (POST /mls/messages): answered like `Plain`. The item id stays on
    /// this device, so an extension can send one item's key with it (`Engine::send_requests`)
    /// even when the message doesn't ask for a push (a reaction's, an opened mark's, an edit's).
    KeyMessage { item: String },
    /// A key backup record: an item deleted, viewed or edited since (404, 409, 410) needs none.
    Backup,
    /// The space's state: then found the group, join by external commit, or just learn the ids.
    Space { then: SpaceThen },
    /// Claim key packages one device at a time, then commit.
    Claim { claim: Claim },
    /// A commit; 200 confirms it, 409 discards it, processes the winner and retries.
    Commit { op: CommitOp },
    /// The inbox.
    Inbox,
    /// Item changes since the cursor.
    Changes,
    /// One item's ciphertext.
    Fetch { id: String },
    /// Several items' ciphertexts at once (`POST /items/fetch`, at most [`crate::FETCH_BATCH`]):
    /// the catch-up after a while offline (phase 5b). Ids are added while it waits to be sent.
    FetchMany { ids: Vec<String> },
    /// Several key backup records at once (`PUT /items/backups`, at most
    /// [`crate::BACKUP_BATCH`]; phase 5b), answered one by one like `Backup`.
    BackupMany { n: u32 },
    /// An item version, its key message and this person's own key backup in one request (request
    /// 470, crate::fast). `epoch`: the group's when the message inside was made.
    Send {
        id: String,
        version: u32,
        inline: bool,
        push: bool,
        #[serde(default)]
        epoch: Option<u64>,
    },
    /// An item's delete and the message that says so, in one request.
    Remove {
        id: String,
        #[serde(default)]
        epoch: Option<u64>,
    },
    /// The whole catch-up in one request: acks and backups out; the inbox, the changes, the key
    /// package count and the account keys back.
    Sync,
    /// An item version was stored; its key goes out next. (Build 16's way: what its outbox still
    /// holds after an update goes out like this.)
    PutItem { id: String, version: u32, inline: bool },
    /// The vault, for a recovery.
    Vault,
    /// This person's key backup, for history on a new device.
    Backups,
    /// The item changes read once from the start, looking for keys that went to a lost device
    /// (request 565): what is missing so far, page by page.
    Look { missing: Vec<Missing> },
    /// How many one-time key packages are left.
    KeyPackageCount,
    /// The space's newest locations (`GET /items/locations`, phase 5c).
    Locations,
    /// This device's account key. Starting over (`start_over`) needs a fresh sign-in from the last 5
    /// minutes; a later answer of 401 `reauth_required` waits for another one (the app asks), and
    /// the requests queued after it wait too, since they need the new key.
    AccountKey {
        #[serde(default)]
        start_over: bool,
    },
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum SpaceThen {
    Found,
    Recover,
    Refresh,
    /// The partner-assisted restore: claim the partner's new devices, then commit.
    Restore,
    /// Self-heal (phase 6a): this device rejoins its space as itself, by external commit.
    Heal,
}

/// Key packages being claimed: for the founding commit, or to add one's own devices.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Claim {
    pub founding: bool,
    /// For the partner-assisted restore: the new key being restored.
    #[serde(default)]
    pub restore: Option<Bytes>,
    pub remaining: Vec<String>,
    pub collected: Vec<(String, Bytes)>,
}

/// A commit to make (again, after a 409).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "c", rename_all = "snake_case")]
pub enum CommitOp {
    Found { group_id: Bytes, key_packages: Vec<(String, Bytes)> },
    Add { key_packages: Vec<(String, Bytes)> },
    Remove { device_ids: Vec<String> },
    Update,
    ExternalJoin,
    /// The partner-assisted restore: the partner's new key, and their new devices.
    Restore { partner_key: Bytes, key_packages: Vec<(String, Bytes)> },
    /// Self-heal (phase 6a): the external commit by which this device rejoins as itself.
    Rejoin,
}

/// One HTTP request in the outbox.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Entry {
    pub id: u64,
    pub method: String,
    pub path: String,
    #[serde(default)]
    pub body: Option<String>,
    pub purpose: Purpose,
    /// Handed to a process until then (Unix seconds); another process leaves it alone.
    #[serde(default)]
    pub lease_until: i64,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct Outbox {
    pub next_id: u64,
    pub entries: Vec<Entry>,
}

/// Work that waits for the group to be free of a pending commit.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "o", rename_all = "snake_case")]
pub enum Op {
    /// Send an item version's key (and the ciphertext inline, when small). `push`: a new item,
    /// whose key message asks the server for the partner's content push (`itemId`).
    SendKey {
        id: String,
        version: u32,
        inline: Option<Bytes>,
        #[serde(default)]
        push: bool,
    },
    /// Send an application message as is.
    Notice { message: AppMessage },
    /// Make a commit.
    Commit { op: CommitOp },
}

/// The MLS application messages devices send each other (JSON inside MLS).
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(tag = "t", rename_all = "snake_case")]
pub enum AppMessage {
    /// An item version's key: `h` is SHA-256 of its ciphertext, `va` its visible-at time, `vo`
    /// view-once; `ct` and `cm` carry a small ciphertext and its commitment inline.
    Key {
        id: String,
        v: u32,
        k: Bytes,
        h: Bytes,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        va: Option<i64>,
        #[serde(default, skip_serializing_if = "std::ops::Not::not")]
        vo: bool,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        ct: Option<Bytes>,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        cm: Option<Bytes>,
        /// A dated letter's teaser (owner, 9 Dec): its kind and the day it opens, sealed in this
        /// message like the key, so the partner's phone shows the envelope and its date before the
        /// letter itself is released. Scheduled notes and jar notes carry none.
        #[serde(default, skip_serializing_if = "Option::is_none")]
        te: Option<Teaser>,
    },
    /// The author deleted an item: drop its plaintext, key and notification.
    Delete { id: String },
    /// The sender checked this person's safety code.
    Verified,
    /// A partner-assisted restore (ENCRYPTION.md §4): the space's item keys, for the restored
    /// device, which backs them up under its new backup key. Sent in parts.
    Keys { items: Vec<KeyEntry> },
    /// The space is closed (ENCRYPTION.md §8): every device stops and deletes its group state.
    Closed,
    /// A device's newest location's key (phase 5c, crate::location): `h` is SHA-256 of the
    /// ciphertext at the server's one row for that device, `at` when it was taken. Never backed up.
    Location { v: u32, k: Bytes, h: Bytes, at: i64 },
    /// A device that rejoined after falling behind (phase 6a, ENCRYPTION.md §12.3): the keys sent
    /// since `since` (Unix seconds) may never have reached it. Each device sends again, as `Key`
    /// messages, the keys of the items it wrote itself since then (a key's author is its sender).
    KeysWanted { since: i64 },
}

/// What a waiting item may show before it opens (`AppMessage::Key`'s `te`): only ever a dated
/// letter's kind and opening time.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Teaser {
    pub kind: String,
    #[serde(rename = "opensAt")]
    pub opens_at: i64,
}

/// One item key in a restore: as `AppMessage::Key`, with the author (`aa` account, `ad` device).
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct KeyEntry {
    pub id: String,
    pub v: u32,
    pub k: Bytes,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub h: Option<Bytes>,
    pub aa: String,
    pub ad: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub va: Option<i64>,
}

/// What a restoring device keeps until its person checks the partner's safety code: the Welcome
/// that adds it, and everything after it, in order.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct Held {
    pub entries: Vec<(String, Bytes)>,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ItemState {
    /// Opened: the plaintext is here.
    Open,
    /// The key is here, the ciphertext not yet (or held back until `visible_at`).
    Waiting,
    Deleted,
    Viewed,
    /// The partner's item, hidden on this device ("hide for me", phase 5a): its key and plaintext
    /// are gone here, and later versions of it stay away. Only the author deletes for both.
    Hidden,
}

/// One item as this device holds it.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ItemRecord {
    pub id: String,
    pub version: u32,
    #[serde(default)]
    pub key: Option<Bytes>,
    #[serde(default)]
    pub ct_hash: Option<Bytes>,
    /// The author's account and device ("" until known, for a key restored from a backup).
    pub author_account: String,
    pub author_device: String,
    #[serde(default)]
    pub kind: Option<String>,
    /// The item's JSON body.
    #[serde(default)]
    pub body: Option<String>,
    /// Media references (JSON), each with its own file key.
    #[serde(default)]
    pub media: Option<String>,
    #[serde(default)]
    pub visible_at: Option<i64>,
    #[serde(default)]
    pub view_once: bool,
    /// A dated letter's teaser, from its key message (shown only while it waits).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub teaser: Option<Teaser>,
    pub state: ItemState,
    pub mine: bool,
    pub created_at: i64,
    /// The `at` sealed in this version (phase 5c; none in older ones), exactly as sealed:
    /// `created_at` keeps it no later than now on this phone, and a report rebuilds the sealed bytes
    /// from this (`report_items`).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub sealed_at: Option<i64>,
    pub updated_at: i64,
    /// Where this device learned it (phase 5a): its place in the index, 0 for the first. It never
    /// changes, so it orders a screen's items and is the cursor that pages them
    /// (`ItemFilter::before`), whatever their times say.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub place: Option<u64>,
}

/// Item ids in the order this device learned them, as stores before phase 5a kept them: one row
/// (meta `index`), rewritten whole for every new item. Read once, to move to the pages; since then
/// the same shape is one page of the index (meta `index#<n>`).
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct Index {
    pub ids: Vec<String>,
}

/// The index's head (phase 5a; meta `index-head`): how many ids this device has learned. The ids
/// are in pages of [`crate::INDEX_PAGE`] (meta `index#<n>` holds the places from
/// `n * INDEX_PAGE`), so a new item writes one small page, never the whole history.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct IndexHead {
    pub count: u64,
}

/// One kind's items within one index page (meta `kind:<kind>#<n>`): (place, id), sorted by place.
/// A screen reads only the kinds it shows (`items_where`), and a write touches one page of its
/// kind. An item is listed once its kind is known (a waiting dated letter's teaser counts as its
/// kind). The pseudo-kind [`crate::WAITING`] lists the items whose key is here and whose ciphertext
/// isn't yet.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct KindPage {
    pub ids: Vec<(u64, String)>,
}

/// Each kind with entries, and the index pages it has entries in, ascending (meta `kinds`).
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct KindMap {
    pub kinds: std::collections::BTreeMap<String, Vec<u64>>,
}

/// Which items a screen reads (`Engine::items_where`). Empty `kinds`: every kind. `since`: only
/// items changed at or after it (seconds). `limit`: the last ones this device learned. `before`:
/// only items learned before that place (phase 5a: the cursor for the page before, its first
/// item's `place`).
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct ItemFilter {
    pub kinds: Vec<String>,
    pub since: Option<i64>,
    pub limit: Option<u32>,
    pub before: Option<u64>,
}

/// Keys this process couldn't back up (an extension has no backup key); the app does it later.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct Backlog {
    pub items: Vec<(String, u32)>,
}

/// What the space shows: security warnings and join/removal notices.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct Notes {
    pub warnings: Vec<String>,
    pub notices: Vec<String>,
}

/// The pairing message each side sends: its account and the MAC under the invite's key.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PairingSecret {
    pub secret: Bytes,
    pub inviter: bool,
}

/// A link offer this (old) device showed.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LinkOfferSecret {
    pub one_time: Bytes,
    pub link_secret: Bytes,
}

/// This person's settings the extensions read: the partner's name (for notification titles) and
/// locked notifications (ENCRYPTION.md decision 5).
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct Prefs {
    #[serde(default)]
    pub partner_name: Option<String>,
    #[serde(default)]
    pub locked_notifications: bool,
}

/// What the notification extension showed for an item, kept so the app and the widgets read it
/// without opening the item again (the latest few).
#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq, Eq)]
pub struct Notified {
    pub items: Vec<NotifiedItem>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq, Eq)]
pub struct NotifiedItem {
    pub item_id: String,
    pub kind: Option<String>,
    pub title: Option<String>,
    pub body: String,
    pub opened: bool,
    pub at: i64,
}

/// The jar on this phone (MIGRATION-MAP.md section 6: the "seen" state stays on the phone, bounded
/// by the notes in the jar): what the draw remembers, and the history of pulls. The notes are the
/// partner's `jar` items; a deleted or edited note changes its pulls too (decision 7).
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct JarState {
    /// Pulls so far (each one's ordinal).
    #[serde(default)]
    pub revision: u32,
    /// Notes drawn since the mood's set last ran out.
    #[serde(default)]
    pub seen: Vec<String>,
    /// Notes ever drawn on this phone.
    #[serde(default)]
    pub ever: Vec<String>,
    /// The last few themes drawn (newest first).
    #[serde(default)]
    pub recent: Vec<String>,
    #[serde(default)]
    pub last_note: Option<String>,
    /// Today's first pull: (day, pull id).
    #[serde(default)]
    pub daily: Option<(String, String)>,
    /// The pulls, oldest first; at most [`crate::items::JAR_HISTORY_MAX`] (kept ones stay longest).
    #[serde(default)]
    pub pulls: Vec<JarPull>,
}

/// One pull from the jar.
#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct JarPull {
    /// The pull's own id (the app's request id: pulling again with it returns this one).
    pub id: String,
    /// The jar note (an item id).
    pub note_id: String,
    /// The owner's day it was pulled on (`YYYY-MM-DD`, their time zone).
    pub day: String,
    /// Unix seconds.
    pub at: i64,
    pub ordinal: u32,
    /// Kept ("save this one").
    #[serde(default)]
    pub saved: bool,
    /// Drawn before.
    #[serde(default)]
    pub revisited: bool,
    /// The note's first draw by this person.
    #[serde(default)]
    pub fresh: bool,
}
