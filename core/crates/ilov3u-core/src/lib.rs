//! ilov3u's engine (ENCRYPTION.md §10): accounts and devices, pairing and linking, the space's MLS
//! group, sending and opening items, sync, push handling, and the widgets' snapshot.
//!
//! **Sans-I/O.** The engine never touches the network. Every call that needs the server queues
//! an HTTP request in the outbox (kept in the store, so a restart carries on); the host takes them
//! with [`Engine::next_requests`], runs them in order with the session token and the device header,
//! and hands each answer back to [`Engine::handle_response`]. The answer decides what comes next:
//! a claimed key package leads to a commit, a 409 to processing the winner and trying again.
//!
//! **One store, several processes.** The app, the notification extension and the widgets share one
//! store; every call runs inside one `Store::transact` (the cross-process lock, then one SQLite
//! transaction), and nothing inside waits on the network. A request handed to one process is leased
//! to it for a minute, so another process doesn't send it twice.
//!
//! **Keys.** The store key opens the store. The account and backup keys ([`AccountSecrets`]) live in
//! the app's own Keychain group, not in the store: the app hands them over with
//! [`Engine::unlock`]. Without them (in an extension) the engine still receives and opens items, and
//! leaves the key backups to the app ([`Backlog`]).

#![forbid(unsafe_code)]

pub mod b64;
mod error;
mod fast;
mod feelings;
pub mod items;
mod location;
pub mod model;
mod notify;
mod signals;
mod stats;
mod time;

use std::collections::HashSet;
use std::path::Path;

use ilov3u_crypto::backup::{unwrap_item_key, wrap_item_key};
use ilov3u_crypto::cert::{account_public_key, verify_certificate};
use ilov3u_crypto::item::{commitment, open_item, seal_item, verify_ciphertext_hash, ItemContext};
use ilov3u_crypto::link::{LinkChannel, LinkOffer, LinkQr, LinkedKeys};
use ilov3u_crypto::pairing::{InviteKeys, Role};
use ilov3u_crypto::{media, recovery, safety, sha256, vault};
use ilov3u_mls::openmls::prelude::{tls_codec::Deserialize as _, tls_codec::Serialize as _, KeyPackageIn};
use ilov3u_mls::{Device, Incoming, Member, MlsError, Space, SpaceAccounts};
use ilov3u_store::{Provider, Table};
use serde::de::DeserializeOwned;
use serde::Serialize;
use serde_json::{json, Value};
use zeroize::Zeroizing;

pub use b64::Bytes;
pub use error::CoreError;
pub use items::KNOWS;
pub use fast::{Changed, ChangedItem, LiveResult, Sending};
pub use model::*;
pub use notify::{present, Presentation, FALLBACK};
pub use time::{iso8601, parse_iso8601};

/// The engine's version string.
pub fn version() -> &'static str {
    env!("CARGO_PKG_VERSION")
}

/// The engine's result.
pub type Result<T> = std::result::Result<T, CoreError>;

/// Where an invite link points; the secret rides in the fragment, which never reaches the server.
pub const INVITE_LINK_BASE: &str = "https://ilov3u.love/pair#";
/// Ciphertexts up to this size ride inline in the key message (and so in the push).
pub const INLINE_MAX: usize = 3072;
/// lists/100 A1 (the legal audit's gap 8): no item's plaintext is shorter than this, so a small
/// item's size (which feeling, which battery level, which signal or comfort, where) says nothing:
/// Padmé then rounds every one of them to the same 544 bytes. Longer items keep Padmé's rounding.
pub const PLAIN_FLOOR: usize = 512;
/// The most items one fetch asks for, and the most key backups one request stores (phase 5b): a
/// week offline (2,000 items) catches up in a few dozen requests, well inside the server's 300 a
/// minute per device.
pub const FETCH_BATCH: usize = 100;
pub const BACKUP_BATCH: usize = 100;
/// How long a request handed to one process is left alone by the others.
pub const LEASE_SECS: i64 = 60;
/// Below this many one-time key packages on the server, the device tops them up.
pub const KEY_PACKAGES_LOW: u64 = 5;
const NOTES_MAX: usize = 50;
const NOTIFIED_MAX: usize = 20;

/// Item keys per MLS message in a partner-assisted restore (each entry is about 250 bytes).
const KEYS_PER_MESSAGE: usize = 200;

/// Self-heal (phase 6a, ENCRYPTION.md §12.3). The server drops an inbox entry after this many days
/// (its inbox and the key packages' life): a device away longer may have missed a commit or a key.
pub const INBOX_DAYS: i64 = 30;
/// After a rejoin that failed (a group this device refuses), the next try waits this long.
const HEAL_RETRY_SECS: i64 = 3600;
/// The most item keys one device sends again for a rejoined device (the newest first).
const KEYS_AGAIN_MAX: usize = 2000;
/// A look for missing keys (request 565) asks from this long before the oldest missing item's last
/// change on the server: its author goes by their own clock, from when they wrote it, and a phone
/// that was offline sends it later.
const LOOK_MARGIN_SECS: i64 = 86_400;
/// Each device updates its own leaf at least this often (phase 6b, ENCRYPTION.md §2), and sooner
/// when the leaf it joined with (its key package's) would run out within it.
pub const LEAF_DAYS: i64 = 7;

/// Whether this device's leaf is due for its Update: a week since its last fresh leaf, or the key
/// package it joined with running out within a week. A device in a group from before `leaf_at`
/// counts from now.
fn leaf_update_due(sm: &mut SpaceMeta, space: &Space) -> bool {
    let t = now();
    if sm.leaf_at == 0 {
        sm.leaf_at = t;
    }
    t - sm.leaf_at >= LEAF_DAYS * 86_400 || space.own_leaf_ends().is_some_and(|end| (end as i64) - t < LEAF_DAYS * 86_400)
}

/// An HTTP request for the host. `path` is under the API root (`/api`); `body` is JSON.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HttpRequest {
    pub id: u64,
    pub method: String,
    pub path: String,
    pub body: Option<String>,
}

/// A person's account key (its 32-byte Ed25519 seed) and backup key. The host keeps them in its
/// own Keychain group (this device only) and in the vault.
#[derive(Clone)]
pub struct AccountSecrets {
    pub account_seed: Zeroizing<[u8; 32]>,
    pub backup_key: Zeroizing<[u8; 32]>,
}

impl core::fmt::Debug for AccountSecrets {
    fn fmt(&self, f: &mut core::fmt::Formatter<'_>) -> core::fmt::Result {
        f.write_str("AccountSecrets(..)")
    }
}

impl AccountSecrets {
    /// A new account key and backup key, made at sign-up.
    pub fn generate() -> Result<Self> {
        Ok(AccountSecrets { account_seed: Zeroizing::new(random()?), backup_key: Zeroizing::new(random()?) })
    }

    /// The account key's public half.
    pub fn account_key(&self) -> [u8; 32] {
        account_public_key(&self.account_seed)
    }
}

/// What the app shows about the engine.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Status {
    pub account_id: Option<String>,
    pub device_id: Option<String>,
    pub space_id: Option<String>,
    pub joined: bool,
    pub removed: bool,
    /// The space was closed: read-only, nothing new can be sent or opened.
    pub closed: bool,
    pub epoch: Option<u64>,
    pub unlocked: bool,
    pub pending_requests: u32,
    pub verified: bool,
    pub verified_by_partner: bool,
    /// The safety code changed (the partner started over, or this device did) and the two haven't
    /// checked it again: the app shows a banner.
    pub safety_changed: bool,
    /// The partner started over and this person checked their new safety code: this device can
    /// help restore their space ([`Engine::help_restore`]).
    pub can_help_restore: bool,
    /// This device started over and waits for the partner's help.
    pub restoring: bool,
    /// Nothing new is sent until the partner's changed safety code is checked again (QC F6).
    pub sends_held: bool,
    /// A start over waited too long (more than 5 minutes after its fresh sign-in) and the server
    /// refused it: the app asks for another fresh sign-in, then syncs, and it goes through.
    pub start_over_reauth: bool,
    pub warnings: Vec<String>,
    pub notices: Vec<String>,
}

/// One reported item as the report carries it (ACCOUNTS.md section 6; the format is in
/// scripts/moderation/report-seal.mjs): the version's key and the content exactly as it was sealed,
/// so the moderator can check it against the sealed copy still on the server.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ReportItem {
    pub id: String,
    pub version: u32,
    pub key: Vec<u8>,
    pub author_account: String,
    pub author_device: String,
    pub plaintext: Vec<u8>,
}

/// An item as the app shows it.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct OpenedItem {
    pub id: String,
    pub version: u32,
    pub kind: Option<String>,
    /// The item's JSON body, once opened.
    pub body: Option<String>,
    pub media: Option<String>,
    pub mine: bool,
    pub author_device: String,
    /// `open`, `waiting`, `held` (waiting for its visible-at time), `deleted`, `viewed` or `hidden`.
    pub state: String,
    pub visible_at: Option<i64>,
    pub view_once: bool,
    /// While it waits: a dated letter's teaser (JSON `{ "kind": "letter", "opensAt" }`).
    pub teaser: Option<String>,
    pub created_at: i64,
    pub updated_at: i64,
    /// Where this device learned it (phase 5a): the order a screen shows, and the cursor for the
    /// page before (`ItemFilter::before`).
    pub place: u64,
}

/// One device in the space.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DeviceInfo {
    pub device_id: String,
    pub account_id: String,
    pub mine: bool,
    pub this_device: bool,
}

/// What the notification extension shows ([`Engine::handle_push`]).
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct PushResult {
    pub item_id: Option<String>,
    pub kind: Option<String>,
    /// The item's `text`, when it has one and is open (and notifications aren't locked).
    pub text: Option<String>,
    pub opened: bool,
    /// MLS messages processed from the push.
    pub processed: u32,
    /// The notification to show: the item's own once it's open, else the fallback.
    pub presentation: Presentation,
    /// A reply's subtitle (NOTIFICATIONS.md section 2.1): `replying to "…"` with the start of this
    /// person's own message it answers, when that one is open here and shows its words.
    pub subtitle: Option<String>,
    /// The item isn't open yet and a fetch could open it: the host runs [`Engine::push_requests`]
    /// (one inbox fetch, then perhaps the item), then calls `handle_push` again.
    pub needs_fetch: bool,
    /// Held until its visible-at time (the server pushes it again then).
    pub held: bool,
    /// Locked notifications are on: the fallback, whatever the item says.
    pub locked: bool,
}

/// An invite: the link (secret in the fragment) and the inviter's signed-in offer, which the
/// server keeps under the invite id (ACCOUNTS.md's flow, phase 2c's routes).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Invite {
    /// The link to send: the secret is in its fragment, which never reaches a server.
    pub link: String,
    /// The id the server keeps the invite under (32 hex characters, derived from the secret).
    pub invite_id: String,
    /// The inviter's card (name and picture, as the app encodes them), sealed under the card key.
    pub card: Vec<u8>,
    /// The inviter's offer: account id, account key and MAC.
    pub offer: Vec<u8>,
}

/// A safety-code scan's outcome.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ScanOutcome {
    Match,
    Mismatch { their_key: bool, my_key: bool },
}

/// A sealed file's reference: what the item carries for it (JSON on the wire).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, serde::Deserialize)]
pub struct MediaRef {
    pub key: Bytes,
    pub hash: Bytes,
    pub size: u64,
    pub sealed_size: u64,
}

/// What lives only in this process: the account secrets, a link in progress, a recovery waiting
/// for its vault, and requests that failed until the next sync.
#[derive(Default)]
struct Mem {
    secrets: Option<AccountSecrets>,
    link_channel: Option<LinkChannel>,
    recovery: Option<Recovery>,
    parked: HashSet<u64>,
    /// Live events that came before the one they follow: (number, the one before, the event).
    early: Vec<(u64, u64, Value)>,
}

struct Recovery {
    code: Zeroizing<String>,
    account_id: String,
    device_id: String,
}

/// The engine: one store, one device.
pub struct Engine {
    provider: Provider,
    mem: Mem,
}

// ---------- Small helpers ----------

fn random<const N: usize>() -> Result<[u8; N]> {
    let mut out = [0u8; N];
    getrandom::fill(&mut out).map_err(|e| CoreError::Crypto(e.to_string()))?;
    Ok(out)
}

/// A random (version 4) UUID, the form the server's ids take.
pub fn uuid_v4() -> Result<String> {
    let mut b: [u8; 16] = random()?;
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    let h: String = b.iter().map(|x| format!("{x:02x}")).collect();
    Ok(format!("{}-{}-{}-{}-{}", &h[0..8], &h[8..12], &h[12..16], &h[16..20], &h[20..32]))
}

fn now() -> i64 {
    let t = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs() as i64).unwrap_or(0);
    #[cfg(feature = "test-hooks")]
    let t = t + CLOCK_SHIFT.with(std::cell::Cell::get);
    t
}

// The tests' clock (`test-hooks` only, never in the app's build): each test thread moves its own.
#[cfg(feature = "test-hooks")]
thread_local! {
    static CLOCK_SHIFT: std::cell::Cell<i64> = const { std::cell::Cell::new(0) };
}

fn tx<T>(p: &Provider, f: impl FnOnce(&Provider) -> Result<T>) -> Result<T> {
    p.store().transact(|_| f(p))
}

fn load<T: DeserializeOwned>(p: &Provider, name: &str) -> Result<Option<T>> {
    match p.store().meta(name)? {
        Some(v) => Ok(Some(serde_json::from_slice(&v)?)),
        None => Ok(None),
    }
}

/// The item's notification words, whoever shows them. The last line shown per type stays here, so
/// the next is never the same.
fn worded(p: &Provider, r: &ItemRecord, body: &Value, prefs: &Prefs) -> Result<Presentation> {
    let mut rotation: notify::Rotation = load_or(p, "rotation")?;
    let before = rotation.clone();
    let words = notify::present_rotating(r.kind.as_deref(), body, r.view_once, prefs.partner_name.as_deref().unwrap_or(""), prefs.locked_notifications, &mut rotation);
    if rotation != before {
        save(p, "rotation", &rotation)?;
    }
    Ok(words)
}

/// What a reply's notification quotes: the start of this person's own message it answers, when
/// that one is open here, has words and keeps none of them hidden (a spoiler, a photo seen once).
fn reply_quote(p: &Provider, body: &Value) -> Result<Option<String>> {
    let Some(parent) = str_field(body, "replyTo") else { return Ok(None) };
    let Some(quoted) = item(p, &parent)? else { return Ok(None) };
    if !quoted.mine || quoted.state != ItemState::Open || quoted.view_once || quoted.kind.as_deref() != Some(items::CHAT) {
        return Ok(None);
    }
    let words = quoted.body.as_deref().map(|b| json_body(b.as_bytes())).unwrap_or(Value::Null);
    if words.get("spoiler") == Some(&Value::Bool(true)) || words.get("spoilerCaption") == Some(&Value::Bool(true)) {
        return Ok(None);
    }
    Ok(str_field(&words, "text").and_then(|t| notify::reply_subtitle(&t)))
}

fn load_or<T: DeserializeOwned + Default>(p: &Provider, name: &str) -> Result<T> {
    Ok(load(p, name)?.unwrap_or_default())
}

fn save<T: Serialize>(p: &Provider, name: &str, value: &T) -> Result<()> {
    p.store().put_meta(name, &Zeroizing::new(serde_json::to_vec(value)?))?;
    Ok(())
}

fn forget(p: &Provider, name: &str) -> Result<()> {
    p.store().delete(Table::Meta, name.as_bytes())?;
    Ok(())
}

fn item(p: &Provider, id: &str) -> Result<Option<ItemRecord>> {
    match p.store().item(id)? {
        Some(v) => Ok(Some(serde_json::from_slice(&v)?)),
        None => Ok(None),
    }
}

// ---------- The index (phase 5a: paged) ----------
//
// Every item has a place: the order this device learned it, from 0. The ids are kept in pages of
// INDEX_PAGE (meta `index#<n>`), with the count in `index-head`; each kind's items within a page are
// in their own small page (meta `kind:<kind>#<n>`, sorted by place), and `kinds` says which pages
// each kind has. So writing an item touches a few small pages whatever the history's length, a
// screen reads only its kinds, and a place is a cursor that pages them.

/// Ids per index page.
pub const INDEX_PAGE: u64 = 256;
/// The pseudo-kind that lists the items whose key is here and whose ciphertext isn't yet.
pub const WAITING: &str = "~waiting";

fn index_page_key(n: u64) -> String {
    format!("index#{n}")
}

fn kind_page_key(kind: &str, n: u64) -> String {
    format!("kind:{kind}#{n}")
}

/// The index's head; a store from before phase 5a moves to the pages first (once).
fn index_head(p: &Provider) -> Result<IndexHead> {
    match load::<IndexHead>(p, "index-head")? {
        Some(head) => Ok(head),
        None => migrate_index(p),
    }
}

/// The kind an item is listed under: its own once readable, a waiting dated letter's teaser's.
fn listed_kind(record: &ItemRecord) -> Option<&str> {
    record.kind.as_deref().or(record.teaser.as_ref().map(|t| t.kind.as_str()))
}

/// Every list an item belongs in: its kind, and [`WAITING`] while its ciphertext is still to come.
fn listings(record: &ItemRecord) -> Vec<String> {
    let mut out = Vec::new();
    if let Some(kind) = listed_kind(record) {
        out.push(kind.to_owned());
    }
    if record.state == ItemState::Waiting && record.key.is_some() {
        out.push(WAITING.into());
    }
    out
}

/// Moves a store from before phase 5a (one `index` row, and phase 4c's per-kind rows) to the pages,
/// giving each item its place. Done once, in the transaction that first needs it.
fn migrate_index(p: &Provider) -> Result<IndexHead> {
    #[derive(serde::Deserialize, Default)]
    struct OldKinds {
        #[serde(default)]
        kinds: Vec<String>,
    }
    let old: Index = load_or(p, "index")?;
    let old_kinds: OldKinds = load_or(p, "index-kinds")?;
    for kind in &old_kinds.kinds {
        forget(p, &format!("index:{kind}"))?;
    }
    forget(p, "index-kinds")?;
    let mut head = IndexHead::default();
    let mut page = Index::default();
    let mut pages: std::collections::BTreeMap<(String, u64), KindPage> = Default::default();
    for id in old.ids {
        let Some(mut record) = item(p, &id)? else { continue };
        let place = head.count;
        head.count += 1;
        page.ids.push(id.clone());
        if page.ids.len() as u64 == INDEX_PAGE {
            save(p, &index_page_key(place / INDEX_PAGE), &page)?;
            page = Index::default();
        }
        record.place = Some(place);
        p.store().put_item(&record.id, &Zeroizing::new(serde_json::to_vec(&record)?))?;
        for kind in listings(&record) {
            pages.entry((kind, place / INDEX_PAGE)).or_default().ids.push((place, id.clone()));
        }
    }
    if !page.ids.is_empty() {
        save(p, &index_page_key((head.count - 1) / INDEX_PAGE), &page)?;
    }
    let mut map = KindMap::default();
    for ((kind, n), list) in pages {
        save(p, &kind_page_key(&kind, n), &list)?;
        map.kinds.entry(kind).or_default().push(n);
    }
    save(p, "kinds", &map)?;
    save(p, "index-head", &head)?;
    forget(p, "index")?;
    Ok(head)
}

/// Gives `id` the next place.
fn append_index(p: &Provider, id: &str) -> Result<u64> {
    let mut head = index_head(p)?;
    let place = head.count;
    let key = index_page_key(place / INDEX_PAGE);
    let mut page: Index = if place % INDEX_PAGE == 0 { Index::default() } else { load_or(p, &key)? };
    page.ids.push(id.to_owned());
    save(p, &key, &page)?;
    head.count += 1;
    save(p, "index-head", &head)?;
    Ok(place)
}

/// The kinds map, loaded once per write and saved only when a page came or went.
struct KindsEdit(Option<(KindMap, bool)>);

impl KindsEdit {
    fn map(&mut self, p: &Provider) -> Result<&mut (KindMap, bool)> {
        if self.0.is_none() {
            self.0 = Some((load_or(p, "kinds")?, false));
        }
        Ok(self.0.as_mut().expect("loaded above"))
    }

    fn finish(self, p: &Provider) -> Result<()> {
        match self.0 {
            Some((map, true)) => save(p, "kinds", &map),
            _ => Ok(()),
        }
    }
}

fn list(p: &Provider, kinds: &mut KindsEdit, kind: &str, place: u64, id: &str) -> Result<()> {
    let n = place / INDEX_PAGE;
    let key = kind_page_key(kind, n);
    let mut page: KindPage = load_or(p, &key)?;
    match page.ids.binary_search_by_key(&place, |(at, _)| *at) {
        Ok(_) => return Ok(()),
        Err(at) => page.ids.insert(at, (place, id.to_owned())),
    }
    save(p, &key, &page)?;
    if page.ids.len() == 1 {
        let (map, dirty) = kinds.map(p)?;
        let list = map.kinds.entry(kind.to_owned()).or_default();
        if let Err(at) = list.binary_search(&n) {
            list.insert(at, n);
            *dirty = true;
        }
    }
    Ok(())
}

fn unlist(p: &Provider, kinds: &mut KindsEdit, kind: &str, place: u64) -> Result<()> {
    let n = place / INDEX_PAGE;
    let key = kind_page_key(kind, n);
    let mut page: KindPage = load_or(p, &key)?;
    let Ok(at) = page.ids.binary_search_by_key(&place, |(at, _)| *at) else { return Ok(()) };
    page.ids.remove(at);
    if !page.ids.is_empty() {
        return save(p, &key, &page);
    }
    forget(p, &key)?;
    let (map, dirty) = kinds.map(p)?;
    if let Some(list) = map.kinds.get_mut(kind) {
        list.retain(|x| *x != n);
        if list.is_empty() {
            map.kinds.remove(kind);
        }
        *dirty = true;
    }
    Ok(())
}

/// Stores an item and keeps its lists: a new id gets the next place; a known one keeps its own. A
/// new version whose kind isn't readable yet stays listed under the kind it had.
fn put_item(p: &Provider, record: &ItemRecord) -> Result<()> {
    let existing = item(p, &record.id)?;
    let mut record = record.clone();
    let known = existing.as_ref().and_then(|e| e.place);
    let place = match record.place.or(known) {
        Some(place) => place,
        None => append_index(p, &record.id)?,
    };
    record.place = Some(place);
    p.store().put_item(&record.id, &Zeroizing::new(serde_json::to_vec(&record)?))?;
    fast::note_changed(p, existing.as_ref(), &record)?;
    let before = if known.is_some() { existing.as_ref().map(listings).unwrap_or_default() } else { Vec::new() };
    let mut after = listings(&record);
    if listed_kind(&record).is_none() {
        if let Some(kind) = existing.as_ref().and_then(listed_kind) {
            after.push(kind.to_owned());
        }
    }
    let mut kinds = KindsEdit(None);
    for kind in before.iter().filter(|k| !after.contains(k)) {
        unlist(p, &mut kinds, kind, place)?;
    }
    for kind in after.iter().filter(|k| !before.contains(k)) {
        list(p, &mut kinds, kind, place, &record.id)?;
    }
    kinds.finish(p)?;
    // A `distance` switch (phase 5d): whoever's is now off, their locations go from this phone at
    // once, the partner's and this person's own from their other devices alike.
    if record.kind.as_deref() == Some(items::DISTANCE) {
        location::prune(p, &record.author_account)?;
    }
    Ok(())
}

/// Forgets the index and every list (with the store's items).
fn forget_index(p: &Provider) -> Result<()> {
    let head: IndexHead = load_or(p, "index-head")?;
    for n in 0..head.count.div_ceil(INDEX_PAGE) {
        forget(p, &index_page_key(n))?;
    }
    let map: KindMap = load_or(p, "kinds")?;
    for (kind, pages) in &map.kinds {
        for n in pages {
            forget(p, &kind_page_key(kind, *n))?;
        }
    }
    for name in ["kinds", "index-head", "index", "index-kinds"] {
        forget(p, name)?;
    }
    Ok(())
}

/// Calls `f(place, id)` for the items of `kinds` (every item when empty) learned before `before`,
/// newest first, until it returns false. Reads only the pages it needs.
pub(crate) fn newest_first<K: AsRef<str>>(p: &Provider, kinds: &[K], before: Option<u64>, mut f: impl FnMut(u64, &str) -> Result<bool>) -> Result<()> {
    let head = index_head(p)?;
    let upper = before.unwrap_or(u64::MAX).min(head.count);
    if upper == 0 {
        return Ok(());
    }
    if kinds.is_empty() {
        for n in (0..=(upper - 1) / INDEX_PAGE).rev() {
            let page: Index = load_or(p, &index_page_key(n))?;
            for (i, id) in page.ids.iter().enumerate().rev() {
                let place = n * INDEX_PAGE + i as u64;
                if place < upper && !f(place, id)? {
                    return Ok(());
                }
            }
        }
        return Ok(());
    }
    let map: KindMap = load_or(p, "kinds")?;
    let mut pages: Vec<u64> = kinds.iter().filter_map(|k| map.kinds.get(k.as_ref())).flatten().copied().filter(|n| n * INDEX_PAGE < upper).collect();
    pages.sort_unstable();
    pages.dedup();
    for n in pages.into_iter().rev() {
        let mut entries: Vec<(u64, String)> = Vec::new();
        for kind in kinds {
            if map.kinds.get(kind.as_ref()).is_some_and(|ps| ps.binary_search(&n).is_ok()) {
                entries.extend(load_or::<KindPage>(p, &kind_page_key(kind.as_ref(), n))?.ids);
            }
        }
        entries.sort_unstable_by(|a, b| b.0.cmp(&a.0));
        entries.dedup_by_key(|e| e.0);
        for (place, id) in entries {
            if place < upper && !f(place, &id)? {
                return Ok(());
            }
        }
    }
    Ok(())
}

/// The records of `kinds` (every item when empty), in the order this device learned them.
pub(crate) fn records_of<K: AsRef<str>>(p: &Provider, kinds: &[K]) -> Result<Vec<ItemRecord>> {
    let mut out = Vec::new();
    newest_first(p, kinds, None, |_, id| {
        if let Some(r) = item(p, id)? {
            out.push(r);
        }
        Ok(true)
    })?;
    out.reverse();
    Ok(out)
}

/// The items `filter` asks for, in the order this device learned them: only the kinds asked for
/// are read from the store; with a `limit`, only the last ones (before `before`).
fn items_in(p: &Provider, filter: &ItemFilter) -> Result<Vec<OpenedItem>> {
    let limit = filter.limit.map(|n| n as usize).unwrap_or(usize::MAX);
    let mut out = Vec::new();
    if limit == 0 {
        return Ok(out);
    }
    newest_first(p, &filter.kinds, filter.before, |_, id| {
        let Some(r) = item(p, id)? else { return Ok(true) };
        if filter.since.is_some_and(|since| r.updated_at < since) {
            return Ok(true);
        }
        out.push(opened(&r));
        Ok(out.len() < limit)
    })?;
    out.reverse();
    Ok(out)
}

fn identity(p: &Provider) -> Result<Identity> {
    load(p, "identity")?.ok_or(CoreError::NotReady("no account on this device"))
}

fn device(p: &Provider) -> Result<(Identity, Device)> {
    let identity = identity(p)?;
    let cert = identity.certificate.clone().ok_or(CoreError::NotReady("this device isn't certified"))?;
    let device = Device::load(p, &cert.0)?;
    Ok((identity, device))
}

fn space_meta(p: &Provider) -> Result<SpaceMeta> {
    load_or(p, "space")
}

fn load_space(p: &Provider, sm: &SpaceMeta) -> Result<Option<Space>> {
    match &sm.group_id {
        Some(g) => Ok(Space::load(p, &g.0)?),
        None => Ok(None),
    }
}

fn note(p: &Provider, warning: bool, text: String) -> Result<()> {
    let mut notes: Notes = load_or(p, "notes")?;
    let list = if warning { &mut notes.warnings } else { &mut notes.notices };
    list.push(text);
    if list.len() > NOTES_MAX {
        list.remove(0);
    }
    save(p, "notes", &notes)
}

fn queue(p: &Provider, method: &str, path: String, body: Option<Value>, purpose: Purpose) -> Result<u64> {
    let mut outbox: Outbox = load_or(p, "outbox")?;
    outbox.next_id += 1;
    let id = outbox.next_id;
    outbox.entries.push(Entry { id, method: method.into(), path, body: body.map(|b| b.to_string()), purpose, lease_until: 0 });
    save(p, "outbox", &outbox)?;
    Ok(id)
}

fn queued(p: &Provider, test: impl Fn(&Purpose) -> bool) -> Result<bool> {
    Ok(load_or::<Outbox>(p, "outbox")?.entries.iter().any(|e| test(&e.purpose)))
}

fn push_op(p: &Provider, op: Op, front: bool) -> Result<()> {
    let mut ops: Vec<Op> = load_or(p, "ops")?;
    if front { ops.insert(0, op) } else { ops.push(op) }
    save(p, "ops", &ops)
}

fn key32(bytes: &Bytes) -> Result<[u8; 32]> {
    bytes.array().ok_or_else(|| CoreError::Format("a 32-byte key".into()))
}

fn b64_field(v: &Value, name: &str) -> Result<Vec<u8>> {
    v.get(name).and_then(Value::as_str).and_then(b64::decode).ok_or_else(|| CoreError::Format(format!("{name}")))
}

fn str_field(v: &Value, name: &str) -> Option<String> {
    v.get(name).and_then(Value::as_str).map(str::to_owned)
}

fn key_package_in(bytes: &[u8]) -> Result<KeyPackageIn> {
    KeyPackageIn::tls_deserialize_exact(bytes).map_err(|_| CoreError::Format("a key package".into()))
}

fn base64url(bytes: &[u8]) -> String {
    b64::encode(bytes).replace('+', "-").replace('/', "_").trim_end_matches('=').to_owned()
}

fn from_base64url(text: &str) -> Option<Vec<u8>> {
    let mut s = text.replace('-', "+").replace('_', "/");
    while s.len() % 4 != 0 {
        s.push('=');
    }
    b64::decode(&s)
}

fn hex(bytes: &[u8]) -> String {
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

/// The 16-byte secret in an invite link's fragment.
fn invite_secret(link: &str) -> Result<[u8; 16]> {
    link.rsplit_once('#')
        .and_then(|(_, s)| from_base64url(s))
        .and_then(|s| s.try_into().ok())
        .ok_or_else(|| CoreError::Format("an invite link".into()))
}

/// The space closed: its group state goes from this device; opened items and the pinned keys stay.
fn close_here(p: &Provider, sm: &mut SpaceMeta) -> Result<()> {
    if let Some(space) = load_space(p, sm)? {
        space.delete(p)?;
    }
    for name in ["ops", "invite", "link_offer"] {
        forget(p, name)?;
    }
    sm.group_id = None;
    sm.closed = true;
    save(p, "space", sm)
}

/// The pairing message (Appendix B): `0x01 || id(account) || account key(32) || MAC(32)`.
fn pairing_message(account_id: &str, key: &[u8; 32], mac: &[u8; 32]) -> Result<Vec<u8>> {
    let len = u16::try_from(account_id.len()).map_err(|_| CoreError::Format("account id".into()))?;
    let mut out = vec![1u8];
    out.extend_from_slice(&len.to_be_bytes());
    out.extend_from_slice(account_id.as_bytes());
    out.extend_from_slice(key);
    out.extend_from_slice(mac);
    Ok(out)
}

fn parse_pairing_message(bytes: &[u8]) -> Result<(String, [u8; 32], [u8; 32])> {
    let bad = || CoreError::Format("a pairing message".into());
    if bytes.len() < 3 || bytes[0] != 1 {
        return Err(bad());
    }
    let len = u16::from_be_bytes([bytes[1], bytes[2]]) as usize;
    if bytes.len() != 3 + len + 64 {
        return Err(bad());
    }
    let id = String::from_utf8(bytes[3..3 + len].to_vec()).map_err(|_| bad())?;
    let key = bytes[3 + len..3 + len + 32].try_into().map_err(|_| bad())?;
    let mac = bytes[3 + len + 32..].try_into().map_err(|_| bad())?;
    Ok((id, key, mac))
}

/// The partner: pinned at pairing, or learned from the group's certificates (a linked or recovered
/// device). An id learned later fills in a key pinned without one.
fn partner_of(p: &Provider, sm: &SpaceMeta, me: &Identity) -> Result<Option<Partner>> {
    if let Some(partner) = sm.partner.as_ref().filter(|x| !x.account_id.is_empty()) {
        return Ok(Some(partner.clone()));
    }
    let Some(space) = load_space(p, sm)? else { return Ok(sm.partner.clone()) };
    let other = space.members().into_iter().find(|m| m.account_key.as_slice() != me.account_key.0.as_slice());
    Ok(match (other, &sm.partner) {
        (Some(m), Some(pinned)) if m.account_key.as_slice() != pinned.account_key.0.as_slice() => Some(pinned.clone()),
        (Some(m), _) => Some(Partner { account_id: m.account_id, account_key: Bytes(m.account_key.to_vec()) }),
        (None, pinned) => pinned.clone(),
    })
}

/// The partner key the safety code shows: a changed key (not yet in the group) once the server
/// reports one, else the pinned or group one.
fn partner_to_check(p: &Provider, sm: &SpaceMeta, me: &Identity) -> Result<Option<Partner>> {
    let partner = partner_of(p, sm, me)?;
    Ok(match &sm.pending_partner_key {
        Some(key) => Some(Partner { account_id: partner.map(|x| x.account_id).unwrap_or_default(), account_key: key.clone() }),
        None => partner,
    })
}

/// What `GET /mls/space` says about the partner's account key (ENCRYPTION.md §4): a restoring
/// device learns it (unchecked, the safety code checks it); a device in the group notices a key
/// that isn't the group's, the partner having started over, and shows the safety-code change.
fn learn_partner_key(p: &Provider, sm: &mut SpaceMeta, value: &Value) -> Result<()> {
    let Some(partner_id) = str_field(value, "partner") else { return Ok(()) };
    let key = value.get("accountKeys").and_then(|k| k.get(&partner_id)).and_then(Value::as_str).and_then(b64::decode);
    let Some(key) = key.filter(|k| k.len() == 32) else { return Ok(()) };
    let me = identity(p)?;
    if key == me.account_key.0 {
        return Ok(());
    }
    if sm.restoring {
        if sm.partner.as_ref().is_some_and(|x| x.account_key.0 == key) {
            return Ok(());
        }
        sm.partner = Some(Partner { account_id: partner_id, account_key: Bytes(key.clone()) });
        sm.accounts = Some((me.account_key.clone(), Bytes(key)));
        sm.verified = false;
        sm.safety_changed = true;
        return save(p, "space", sm);
    }
    let Some(space) = load_space(p, sm)? else { return Ok(()) };
    if !space.is_active() || sm.removed || sm.closed {
        return Ok(());
    }
    if space.accounts().contains(&key32(&Bytes(key.clone()))?) {
        // The server's key is the group's again.
        if sm.pending_partner_key.take().is_some() {
            sm.safety_changed = false;
            save(p, "space", sm)?;
        }
        return Ok(());
    }
    if sm.pending_partner_key.as_ref().is_some_and(|k| k.0 == key) {
        return Ok(());
    }
    sm.pending_partner_key = Some(Bytes(key));
    sm.verified = false;
    sm.verified_by_partner = false;
    sm.safety_changed = true;
    save(p, "space", sm)?;
    note(p, false, "your partner's safety code changed: they started over on a new phone. Check it together before you help restore their space".into())
}

/// A restoring device's held entries (the Welcome and what followed), once its person checked
/// the partner's safety code.
fn release_held(p: &Provider, mem: &Mem, sm: &mut SpaceMeta) -> Result<()> {
    let held: Held = load_or(p, "held")?;
    forget(p, "held")?;
    for (kind, body) in held.entries {
        process_entry(p, mem, sm, &kind, &body.0)?;
        *sm = space_meta(p)?;
    }
    Ok(())
}

/// The partner-assisted restore went through (this device committed it): the partner's new key
/// is pinned, and the space's item keys go to their new device over MLS.
fn finish_restore(p: &Provider, partner_key: &Bytes) -> Result<()> {
    let me = identity(p)?;
    let mut sm = space_meta(p)?;
    let Some(space) = load_space(p, &sm)? else { return Ok(()) };
    let accounts = space.accounts();
    let partner_id = partner_of(p, &sm, &me)?.map(|x| x.account_id).unwrap_or_default();
    sm.accounts = Some((Bytes(accounts.a.to_vec()), Bytes(accounts.b.to_vec())));
    sm.partner = Some(Partner { account_id: partner_id, account_key: partner_key.clone() });
    sm.pending_partner_key = None;
    sm.safety_changed = false;
    save(p, "space", &sm)?;
    let mut entries = Vec::new();
    for r in records_of::<&str>(p, &[])? {
        let Some(k) = r.key.clone() else { continue };
        // A view-once item is never handed to a new device (ENCRYPTION.md §3).
        if r.view_once || matches!(r.state, ItemState::Deleted | ItemState::Viewed | ItemState::Hidden) {
            continue;
        }
        entries.push(KeyEntry { id: r.id, v: r.version, k, h: r.ct_hash, aa: r.author_account, ad: r.author_device, va: r.visible_at });
    }
    for part in entries.chunks(KEYS_PER_MESSAGE) {
        push_op(p, Op::Notice { message: AppMessage::Keys { items: part.to_vec() } }, false)?;
    }
    push_op(p, Op::Notice { message: AppMessage::Verified }, false)?;
    note(p, false, "you restored your partner's space on their new phone".into())
}

/// lists/100 A2 (the legal audit's gap 2): an item that just went (deleted by its author, by the
/// partner, by the server, seen once, or hidden here) and the stored files it named, for the app:
/// it removes their opened copies (MediaScheme) and the item's delivered notifications. Kept in the
/// store until the app takes them, since an extension may drop an item while the app isn't running.
#[derive(Debug, Clone, Default, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
pub struct GoneItem {
    pub id: String,
    pub objects: Vec<String>,
}

#[derive(Debug, Clone, Default, serde::Serialize, serde::Deserialize)]
struct Gone {
    items: Vec<GoneItem>,
}

/// The most gone items kept for the app (the oldest go first: their copies are long out by then).
const GONE_MAX: usize = 2_000;

fn note_gone(p: &Provider, record: &ItemRecord) -> Result<()> {
    // Never opened here: no copy and no notification of it (a catch-up's old deletions skip this).
    if record.body.is_none() && record.media.is_none() {
        return Ok(());
    }
    let media = record.media.as_deref().and_then(|m| serde_json::from_str::<Value>(m).ok());
    let mut gone: Gone = load_or(p, "gone")?;
    gone.items.retain(|g| g.id != record.id);
    gone.items.push(GoneItem { id: record.id.clone(), objects: items::media_objects(&media) });
    let over = gone.items.len().saturating_sub(GONE_MAX);
    gone.items.drain(..over);
    save(p, "gone", &gone)
}

fn tombstone(p: &Provider, record: &mut ItemRecord, state: ItemState) -> Result<()> {
    note_gone(p, record)?;
    record.key = None;
    record.body = None;
    record.media = None;
    record.ct_hash = None;
    record.state = state;
    record.updated_at = now();
    put_item(p, record)
}

fn opened(record: &ItemRecord) -> OpenedItem {
    let held = record.state == ItemState::Waiting && record.visible_at.is_some_and(|t| t > now());
    OpenedItem {
        id: record.id.clone(),
        version: record.version,
        kind: record.kind.clone(),
        body: record.body.clone(),
        media: record.media.clone(),
        mine: record.mine,
        author_device: record.author_device.clone(),
        state: match record.state {
            ItemState::Open => "open",
            ItemState::Waiting if held => "held",
            ItemState::Waiting => "waiting",
            ItemState::Deleted => "deleted",
            ItemState::Viewed => "viewed",
            ItemState::Hidden => "hidden",
        }
        .into(),
        visible_at: record.visible_at,
        view_once: record.view_once,
        teaser: record.teaser.as_ref().filter(|_| record.state == ItemState::Waiting).and_then(|t| serde_json::to_string(t).ok()),
        created_at: record.created_at,
        updated_at: record.updated_at,
        place: record.place.unwrap_or(0),
    }
}

/// Opens an item version's ciphertext with its key, checking the hash the key message carried and
/// the commitment the server stored.
fn open_record(sm: &SpaceMeta, record: &mut ItemRecord, ciphertext: &[u8], stored_commitment: &[u8]) -> Result<()> {
    let key = key32(record.key.as_ref().ok_or(CoreError::NotReady("no key for this item"))?)?;
    if let Some(h) = &record.ct_hash {
        verify_ciphertext_hash(ciphertext, &h.0)?;
    }
    let ctx = ItemContext {
        space_id: sm.space_id.clone().ok_or(CoreError::NotReady("no space"))?,
        item_id: record.id.clone(),
        version: record.version,
        author_account: record.author_account.clone(),
        author_device: record.author_device.clone(),
    };
    let plain = Zeroizing::new(open_item(&key, &ctx, ciphertext, stored_commitment)?);
    let value: Value = serde_json::from_slice(&plain)?;
    record.kind = str_field(&value, "kind");
    record.body = value.get("body").map(Value::to_string);
    record.media = value.get("media").filter(|m| !m.is_null()).map(Value::to_string);
    // The author's send time (sealed since 5c), never later than now on this phone.
    record.sealed_at = value.get("at").and_then(Value::as_i64);
    if let Some(at) = record.sealed_at.filter(|at| *at > 0) {
        record.created_at = at.min(now());
    }
    record.state = ItemState::Open;
    record.updated_at = now();
    Ok(())
}

fn backup(p: &Provider, mem: &Mem, id: &str, version: u32) -> Result<()> {
    let Some(secrets) = &mem.secrets else {
        let mut backlog: Backlog = load_or(p, "backlog")?;
        if !backlog.items.contains(&(id.to_owned(), version)) {
            backlog.items.push((id.to_owned(), version));
            save(p, "backlog", &backlog)?;
        }
        return Ok(());
    };
    let Some(record) = item(p, id)? else { return Ok(()) };
    let (Some(key), false) = (&record.key, record.view_once) else { return Ok(()) };
    if record.version != version {
        return Ok(());
    }
    let wrapped = wrap_item_key(&secrets.backup_key, &random()?, id, version, &key32(key)?)?;
    queue_backup(p, json!({ "id": id, "version": version, "record": b64::encode(&wrapped) }))
}

/// A key backup record joins a batch still waiting to be sent (phase 5b), or starts one.
fn queue_backup(p: &Provider, record: Value) -> Result<()> {
    let mut outbox: Outbox = load_or(p, "outbox")?;
    let open = outbox.entries.iter_mut().rev().find(|e| e.lease_until == 0 && matches!(e.purpose, Purpose::BackupMany { n } if (n as usize) < BACKUP_BATCH));
    if let Some(e) = open {
        let mut body = e.body.as_deref().map(|b| json_body(b.as_bytes())).unwrap_or(Value::Null);
        if let Some(records) = body.get_mut("records").and_then(Value::as_array_mut) {
            records.push(record);
            let n = records.len() as u32;
            e.body = Some(body.to_string());
            e.purpose = Purpose::BackupMany { n };
            return save(p, "outbox", &outbox);
        }
    }
    outbox.next_id += 1;
    let id = outbox.next_id;
    let body = json!({ "records": [record] }).to_string();
    outbox.entries.push(Entry { id, method: "PUT".into(), path: "/items/backups".into(), body: Some(body), purpose: Purpose::BackupMany { n: 1 }, lease_until: 0 });
    save(p, "outbox", &outbox)
}

/// An item's ciphertext is wanted (phase 5b): it joins a batch still waiting to be sent, or starts
/// one; nothing is added when it's already asked for.
fn queue_fetch(p: &Provider, id: &str) -> Result<()> {
    let mut outbox: Outbox = load_or(p, "outbox")?;
    let asked = outbox.entries.iter().any(|e| match &e.purpose {
        Purpose::Fetch { id: f } => f == id,
        Purpose::FetchMany { ids } => ids.iter().any(|f| f == id),
        _ => false,
    });
    if asked {
        return Ok(());
    }
    let open = outbox.entries.iter_mut().rev().find(|e| e.lease_until == 0 && matches!(&e.purpose, Purpose::FetchMany { ids } if ids.len() < FETCH_BATCH));
    if let Some(e) = open {
        if let Purpose::FetchMany { ids } = &mut e.purpose {
            ids.push(id.to_owned());
            e.body = Some(json!({ "ids": ids }).to_string());
        }
        return save(p, "outbox", &outbox);
    }
    outbox.next_id += 1;
    let next = outbox.next_id;
    let ids = vec![id.to_owned()];
    outbox.entries.push(Entry { id: next, method: "POST".into(), path: "/items/fetch".into(), body: Some(json!({ "ids": ids }).to_string()), purpose: Purpose::FetchMany { ids }, lease_until: 0 });
    save(p, "outbox", &outbox)
}

/// Before a batch fetch goes out, the ids already opened another way (an item change, a push's own
/// fetch) come off it, and a batch left with none goes. True when the outbox changed.
fn prune_fetches(p: &Provider, outbox: &mut Outbox, t: i64) -> Result<bool> {
    let mut changed = false;
    for e in outbox.entries.iter_mut() {
        let Purpose::FetchMany { ids } = &mut e.purpose else { continue };
        if e.lease_until > t {
            continue;
        }
        let before = ids.len();
        let mut still = Vec::with_capacity(before);
        for id in ids.drain(..) {
            if item(p, &id)?.is_some_and(|r| r.state == ItemState::Waiting && r.key.is_some() && r.visible_at.is_none_or(|at| at <= t)) {
                still.push(id);
            }
        }
        if still.len() != before {
            changed = true;
            e.body = Some(json!({ "ids": still }).to_string());
        }
        *ids = still;
    }
    let before = outbox.entries.len();
    outbox.entries.retain(|e| !matches!(&e.purpose, Purpose::FetchMany { ids } if ids.is_empty()));
    Ok(changed || outbox.entries.len() != before)
}

/// A fetch the server refused for one item: held until its time, viewed, or deleted.
fn apply_refusal(p: &Provider, me: &Identity, id: &str, error: &str, visible_at: Option<&str>) -> Result<()> {
    let Some(mut r) = item(p, id)? else { return Ok(()) };
    match error {
        "held" => {
            r.visible_at = visible_at.and_then(parse_iso8601).or(r.visible_at);
            put_item(p, &r)
        }
        "viewed" => tombstone(p, &mut r, ItemState::Viewed),
        "deleted" => items::delete_here(p, me, &mut r),
        _ => Ok(()),
    }
}

fn flush_backlog(p: &Provider, mem: &Mem) -> Result<()> {
    if mem.secrets.is_none() {
        return Ok(());
    }
    let backlog: Backlog = load_or(p, "backlog")?;
    if backlog.items.is_empty() {
        return Ok(());
    }
    forget(p, "backlog")?;
    for (id, version) in backlog.items {
        backup(p, mem, &id, version)?;
    }
    Ok(())
}

// ---------- Commits ----------

fn post_commit(p: &Provider, out: &ilov3u_mls::Outgoing, extra: Value, op: CommitOp) -> Result<()> {
    let mut body = json!({
        "epoch": out.epoch - 1,
        "commit": b64::encode(&out.commit),
        "groupInfo": b64::encode(&out.group_info),
    });
    if let (Some(w), Value::Object(map)) = (&out.welcome, &mut body) {
        map.insert("welcome".into(), json!(b64::encode(w)));
    }
    if let (Value::Object(map), Value::Object(more)) = (&mut body, extra) {
        map.extend(more);
    }
    queue(p, "POST", "/mls/commits".into(), Some(body), Purpose::Commit { op })?;
    Ok(())
}

/// The devices an ordinary commit removes for being away (phase 6c): the server keeps them signed
/// in (each rejoins as itself when it opens) and doesn't hand them this commit.
fn away_ids(out: &ilov3u_mls::Outgoing) -> Value {
    json!(out.away.iter().map(|m| m.device_id.clone()).collect::<Vec<_>>())
}

fn run_commit(p: &Provider, device: &Device, space: &mut Option<Space>, sm: &mut SpaceMeta, op: CommitOp) -> Result<()> {
    match &op {
        CommitOp::Found { group_id, key_packages } => {
            let (a, b) = sm.accounts.clone().ok_or(CoreError::NotReady("no pinned partner"))?;
            let accounts = SpaceAccounts::new(key32(&a)?, key32(&b)?).map_err(MlsError::from)?;
            let kps = key_packages.iter().map(|(_, kp)| key_package_in(&kp.0)).collect::<Result<Vec<_>>>()?;
            let (founded, out) = Space::found(p, device, accounts, &key32(group_id)?, kps)?;
            sm.group_id = Some(group_id.clone());
            sm.looked = true;
            save(p, "space", sm)?;
            let ids: Vec<&String> = key_packages.iter().map(|(id, _)| id).collect();
            post_commit(p, &out, json!({ "groupId": b64::encode(&group_id.0), "welcomeFor": ids }), op.clone())?;
            *space = Some(founded);
        }
        CommitOp::Add { key_packages } => {
            let s = space.as_mut().ok_or(CoreError::NotReady("no space"))?;
            let kps = key_packages.iter().map(|(_, kp)| key_package_in(&kp.0)).collect::<Result<Vec<_>>>()?;
            let out = s.add_devices(p, device, kps)?;
            let ids: Vec<&String> = key_packages.iter().map(|(id, _)| id).collect();
            post_commit(p, &out, json!({ "welcomeFor": ids, "away": away_ids(&out) }), op.clone())?;
        }
        CommitOp::Remove { device_ids } => {
            let s = space.as_mut().ok_or(CoreError::NotReady("no space"))?;
            let ids: Vec<&str> = device_ids.iter().map(String::as_str).collect();
            let out = s.remove_devices(p, device, &ids)?;
            post_commit(p, &out, json!({ "removed": device_ids, "away": away_ids(&out) }), op.clone())?;
        }
        CommitOp::Update => {
            let s = space.as_mut().ok_or(CoreError::NotReady("no space"))?;
            let out = s.update(p, device)?;
            post_commit(p, &out, json!({ "away": away_ids(&out) }), op.clone())?;
        }
        CommitOp::ExternalJoin | CommitOp::Rejoin => return Err(CoreError::Format("an external join isn't queued as an op".into())),
        CommitOp::Restore { partner_key, key_packages } => {
            // Nothing is offered without the check (ENCRYPTION.md §4).
            if !sm.verified || sm.pending_partner_key.as_ref() != Some(partner_key) {
                return Err(CoreError::NotAllowed("check your partner's safety code first"));
            }
            let s = space.as_mut().ok_or(CoreError::NotReady("no space"))?;
            let own = key32(&identity(p)?.account_key)?;
            let old = s.accounts().other(&own).ok_or(CoreError::NotReady("no partner"))?;
            let gone: Vec<String> = s.members().into_iter().filter(|m| m.account_key == old).map(|m| m.device_id).collect();
            let kps = key_packages.iter().map(|(_, kp)| key_package_in(&kp.0)).collect::<Result<Vec<_>>>()?;
            let out = s.restore_partner(p, device, key32(partner_key)?, kps)?;
            let ids: Vec<&String> = key_packages.iter().map(|(id, _)| id).collect();
            post_commit(p, &out, json!({ "welcomeFor": ids, "removed": gone }), op.clone())?;
        }
    }
    Ok(())
}

/// Runs the work that waits for the group: application messages and commits, one commit at a time.
fn pump(p: &Provider) -> Result<()> {
    let ops: Vec<Op> = load_or(p, "ops")?;
    if ops.is_empty() {
        return Ok(());
    }
    let Ok((_, device)) = device(p) else { return Ok(()) };
    let mut sm = space_meta(p)?;
    let mut space = load_space(p, &sm)?;
    let mut commit_waiting = queued(p, |x| matches!(x, Purpose::Commit { .. }))?;
    // A commit waits for an inbox fetch already queued (after a 409, the winner is in there), so
    // it's made on the latest epoch.
    let inbox_waiting = queued(p, |x| matches!(x, Purpose::Inbox | Purpose::Sync))?;
    let mut keep = Vec::new();
    for op in ops {
        let mut push_item: Option<String> = None;
        let mut key_for: Option<String> = None;
        let busy = commit_waiting || space.as_ref().is_some_and(Space::has_pending_commit);
        let message = match &op {
            Op::SendKey { .. } | Op::Notice { .. } if busy || space.is_none() || sm.removed => {
                keep.push(op);
                continue;
            }
            Op::Commit { .. } if busy || inbox_waiting || sm.removed => {
                keep.push(op);
                continue;
            }
            Op::Commit { op: c } => {
                match run_commit(p, &device, &mut space, &mut sm, c.clone()) {
                    Ok(()) => commit_waiting = true,
                    Err(e) => note(p, true, format!("a commit couldn't be made: {e}"))?,
                }
                continue;
            }
            Op::Notice { message } => message.clone(),
            Op::SendKey { id, version, inline, push } => {
                let Some(record) = item(p, id)? else { continue };
                key_for = Some(id.clone());
                if record.version != *version {
                    continue;
                }
                let Some(message) = fast::key_message(&record, inline.clone()) else { continue };
                if *push {
                    push_item = Some(id.clone());
                }
                message
            }
        };
        let s = space.as_mut().expect("checked above");
        let data = Zeroizing::new(serde_json::to_vec(&message)?);
        let sealed = s.send(p, &device, &data)?;
        // A new item's key asks the server for the partner's content push (push/content.js).
        let body = match push_item.take() {
            Some(id) => json!({ "message": b64::encode(&sealed), "itemId": id }),
            None => json!({ "message": b64::encode(&sealed) }),
        };
        let purpose = match key_for {
            Some(item) => Purpose::KeyMessage { item },
            None => Purpose::Plain,
        };
        queue(p, "POST", "/mls/messages".into(), Some(body), purpose)?;
    }
    save(p, "ops", &keep)
}

// ---------- Self-heal (phase 6a, ENCRYPTION.md §12.3) ----------

/// Whether a commit of this device's own is on its way (or a join, a restore, a founding): the
/// space's epoch may then be ahead of this device's for a moment, and that's not falling behind.
fn group_busy(p: &Provider, space: &Option<Space>) -> Result<bool> {
    Ok(space.as_ref().is_some_and(Space::has_pending_commit)
        || queued(p, |x| {
            matches!(
                x,
                Purpose::Commit { .. } | Purpose::Claim { .. } | Purpose::Space { then: SpaceThen::Recover | SpaceThen::Found | SpaceThen::Restore | SpaceThen::Heal }
            )
        })?)
}

/// This device can't follow its group: it rejoins as itself, by external commit, from the GroupInfo
/// the server holds. Asked for once; a rejoin that failed waits an hour before the next try.
fn start_heal(p: &Provider, sm: &mut SpaceMeta) -> Result<()> {
    if sm.healing || sm.closed || sm.removed || sm.restoring || sm.group_id.is_none() {
        return Ok(());
    }
    if sm.heal_failed_at > 0 && now() - sm.heal_failed_at < HEAL_RETRY_SECS {
        return Ok(());
    }
    sm.healing = true;
    save(p, "space", sm)?;
    if !queued(p, |x| matches!(x, Purpose::Space { then: SpaceThen::Heal }))? {
        queue(p, "GET", "/mls/space".into(), None, Purpose::Space { then: SpaceThen::Heal })?;
    }
    Ok(())
}

fn heal_failed(p: &Provider, sm: &mut SpaceMeta, why: &str) -> Result<()> {
    sm.healing = false;
    sm.heal_failed_at = now();
    save(p, "space", sm)?;
    note(p, true, format!("this phone couldn't catch up with your space: {why}"))
}

/// Sends again, as `Key` messages (no push), the keys of the items this device wrote itself that
/// changed since `since`: a key's author is the device that sends it, so each device answers for
/// its own. The newest first, at most [`KEYS_AGAIN_MAX`]. The ones a device already has are
/// ignored there (same version).
fn send_own_keys_again(p: &Provider, since: i64) -> Result<()> {
    let me = identity(p)?;
    let Some(own) = me.device_id.clone() else { return Ok(()) };
    let mut again = Vec::new();
    newest_first(p, &[] as &[&str], None, |_, id| {
        if let Some(r) = item(p, id)? {
            let live = matches!(r.state, ItemState::Open | ItemState::Waiting);
            if live && r.key.is_some() && r.author_device == own && r.updated_at >= since {
                again.push((r.id.clone(), r.version));
            }
        }
        Ok(again.len() < KEYS_AGAIN_MAX)
    })?;
    for (id, version) in again.into_iter().rev() {
        push_op(p, Op::SendKey { id, version, inline: None, push: false }, false)?;
    }
    Ok(())
}

// ---------- Incoming ----------

fn handle_app(p: &Provider, mem: &Mem, sm: &mut SpaceMeta, me: &Identity, sender: Member, data: &[u8]) -> Result<()> {
    let message: AppMessage = match serde_json::from_slice(data) {
        Ok(m) => m,
        Err(_) => return note(p, true, "a message this version can't read".into()),
    };
    let own_account = sender.account_key.as_slice() == me.account_key.0.as_slice();
    match message {
        AppMessage::Key { id, v, k, h, va, vo, ct, cm, te } => {
            // The sender's other devices don't keep a view-once item either.
            if vo && own_account {
                return Ok(());
            }
            let existing = item(p, &id)?;
            if let Some(r) = &existing {
                if r.version >= v || matches!(r.state, ItemState::Deleted | ItemState::Viewed | ItemState::Hidden) {
                    return Ok(());
                }
                if r.author_account != sender.account_id && !r.author_account.is_empty() {
                    return note(p, true, "an edit from someone who isn't the item's author".into());
                }
            }
            let t = now();
            let mut record = ItemRecord {
                id: id.clone(),
                version: v,
                key: Some(k),
                ct_hash: Some(h),
                author_account: sender.account_id.clone(),
                author_device: sender.device_id.clone(),
                // A new version (an edit) keeps showing the one before until it opens (phase 5a).
                kind: existing.as_ref().and_then(|r| r.kind.clone()),
                body: existing.as_ref().and_then(|r| r.body.clone()),
                media: existing.as_ref().and_then(|r| r.media.clone()),
                visible_at: va,
                view_once: vo,
                // Only a letter's kind and a time that's still to come; anything else is dropped.
                teaser: te.filter(|t| t.kind == items::LETTER && va.is_some_and(|at| at > now()) && t.opens_at > 0),
                state: ItemState::Waiting,
                mine: own_account,
                created_at: existing.as_ref().map_or(t, |r| r.created_at),
                sealed_at: existing.as_ref().and_then(|r| r.sealed_at),
                updated_at: t,
                place: None,
            };
            let mut fetch = va.is_none_or(|at| at <= t);
            if let (Some(ct), Some(cm)) = (&ct, &cm) {
                match open_record(sm, &mut record, &ct.0, &cm.0) {
                    Ok(()) => fetch = false,
                    Err(e) => note(p, true, format!("an item didn't open: {e}"))?,
                }
            }
            put_item(p, &record)?;
            if record.state == ItemState::Open && items::drop_orphan(p, me, &mut record)? {
                return Ok(());
            }
            if fetch {
                queue_fetch(p, &id)?;
            }
            if !vo {
                backup(p, mem, &id, v)?;
            }
        }
        AppMessage::KeysWanted { since } => {
            // A device of the space rejoined after falling behind (phase 6a): this device's own
            // items' keys since then, again. Never more than the inbox's 30 days back.
            send_own_keys_again(p, since.max(now() - INBOX_DAYS * 86_400))?;
        }
        AppMessage::Delete { id } => match item(p, &id)? {
            Some(mut r) if r.author_account == sender.account_id || r.author_account.is_empty() => {
                items::delete_here(p, me, &mut r)?
            }
            Some(_) => note(p, true, "a delete from someone who isn't the item's author".into())?,
            None => {}
        },
        AppMessage::Keys { items } => {
            // A partner-assisted restore: keys this device doesn't have yet, backed up under this
            // person's (new) backup key; the item changes then open them. Taken only on a device
            // waiting on its own restore, only from the device that committed it, and only for
            // items written by one of the space's two people; the server's record of each item's
            // author is checked again when it opens (apply_view). QC F2.
            let from_restorer = sm.restored_by.as_ref().is_some_and(|r| {
                r.account_id == sender.account_id && r.device_id == sender.device_id && r.account_key.0.as_slice() == sender.account_key.as_slice()
            });
            if !from_restorer {
                // One of this person's own devices restoring the partner: the list is for the
                // partner's new device, not this one.
                if own_account {
                    return Ok(());
                }
                return note(p, true, format!("keys from {} ({}), who didn't restore this device, were refused", sender.device_id, sender.account_id));
            }
            let partner_id = sm.restored_by.as_ref().map(|r| r.account_id.clone()).unwrap_or_default();
            let t = now();
            let mut added = 0;
            let mut refused = 0;
            for e in items {
                if e.aa != me.account_id && e.aa != partner_id {
                    refused += 1;
                    continue;
                }
                if item(p, &e.id)?.is_some_and(|r| r.version >= e.v || matches!(r.state, ItemState::Deleted | ItemState::Viewed)) {
                    continue;
                }
                put_item(
                    p,
                    &ItemRecord {
                        id: e.id.clone(),
                        version: e.v,
                        key: Some(e.k),
                        ct_hash: e.h,
                        mine: e.aa == me.account_id,
                        author_account: e.aa,
                        author_device: e.ad,
                        kind: None,
                        body: None,
                        media: None,
                        visible_at: e.va,
                        view_once: false,
                        teaser: None,
                        state: ItemState::Waiting,
                        created_at: t,
                        sealed_at: None,
                        updated_at: t,
                        place: None,
                    },
                )?;
                backup(p, mem, &e.id, e.v)?;
                added += 1;
            }
            if added > 0 {
                sm.items_cursor = 0;
                save(p, "space", sm)?;
                if !queued(p, |x| matches!(x, Purpose::Changes))? {
                    queue(p, "GET", "/items/changes?since=0".into(), None, Purpose::Changes)?;
                }
                note(p, false, format!("your partner sent {added} keys for your space's history"))?;
            }
            if refused > 0 {
                note(p, true, format!("{refused} keys named an author outside the space and were refused"))?;
            }
        }
        AppMessage::Verified => {
            if !own_account {
                sm.verified_by_partner = true;
                // The restorer's last message after the history's keys: the restore is done.
                if sm.restored_by.as_ref().is_some_and(|r| r.device_id == sender.device_id && r.account_id == sender.account_id) {
                    sm.restored_by = None;
                }
                save(p, "space", sm)?;
                note(p, false, "your partner checked your safety code".into())?;
            }
        }
        AppMessage::Location { v, k, h, at } => {
            // A device's newest location key (phase 5c): kept until a newer one, never backed up;
            // the ciphertext is fetched from the server's one row for that device.
            if sender.device_id == me.device_id.clone().unwrap_or_default() {
                return Ok(());
            }
            let mut l = location::load(p)?;
            if l.entries.iter().any(|e| e.device == sender.device_id && (e.v, e.at) >= (v, at)) {
                return Ok(());
            }
            l.entries.retain(|e| e.device != sender.device_id);
            l.entries.push(location::LocEntry {
                device: sender.device_id.clone(),
                account: sender.account_id.clone(),
                mine: own_account,
                v,
                k,
                h,
                at: at.min(now()),
                body: None,
            });
            location::save(p, &l)?;
            if !queued(p, |x| matches!(x, Purpose::Locations))? {
                queue(p, "GET", "/items/locations".into(), None, Purpose::Locations)?;
            }
        }
        AppMessage::Closed => {
            close_here(p, sm)?;
            note(p, false, if own_account { "you closed the space" } else { "your partner closed the space" }.into())?;
        }
    }
    Ok(())
}

fn process_entry(p: &Provider, mem: &Mem, sm: &mut SpaceMeta, kind: &str, body: &[u8]) -> Result<()> {
    let (me, device) = device(p)?;
    // What was still queued for a space that has closed can't be opened any more.
    if sm.closed && kind != "welcome" {
        return Ok(());
    }
    // A restoring device holds the Welcome that adds it, and everything after it, until its
    // person checks the partner's safety code (ENCRYPTION.md §4); what came before is the old
    // group's.
    if sm.restoring && !sm.verified {
        let mut held: Held = load_or(p, "held")?;
        if kind == "welcome" || !held.entries.is_empty() {
            held.entries.push((kind.into(), Bytes(body.to_vec())));
            save(p, "held", &held)?;
            if kind == "welcome" {
                note(p, false, "your partner added this phone: check their safety code to open your space".into())?;
            }
        }
        return Ok(());
    }
    if sm.restoring && kind != "welcome" && load_space(p, sm)?.is_none() {
        return Ok(());
    }
    if kind == "welcome" {
        if load_space(p, sm)?.is_some() {
            return Ok(());
        }
        let expected = match &sm.accounts {
            Some((a, b)) => Some(SpaceAccounts::new(key32(a)?, key32(b)?).map_err(MlsError::from)?),
            None => None,
        };
        return match Space::join_from_welcome_by(p, &device, body, expected) {
            Ok((space, sender)) => {
                let accounts = space.accounts();
                sm.group_id = Some(Bytes(space.group_id()));
                sm.accounts = Some((Bytes(accounts.a.to_vec()), Bytes(accounts.b.to_vec())));
                sm.removed = false;
                sm.closed = false;
                sm.leaf_at = now();
                sm.looked = true;
                let restored = std::mem::take(&mut sm.restoring);
                if restored {
                    sm.safety_changed = false;
                    // Only the partner's device that committed the restore sends the history's
                    // keys (finish_restore); nobody else's `Keys` are ever taken.
                    sm.restored_by = (sender.account_key.as_slice() != me.account_key.0.as_slice())
                        .then(|| Restorer { account_id: sender.account_id.clone(), account_key: Bytes(sender.account_key.to_vec()), device_id: sender.device_id.clone() });
                }
                save(p, "space", sm)?;
                note(p, false, "joined the space".into())?;
                if restored {
                    // Checked before the Welcome was opened: the partner hears it.
                    push_op(p, Op::Notice { message: AppMessage::Verified }, false)?;
                    note(p, false, "your partner restored your space on this phone".into())?;
                    return Ok(());
                }
                // Signed up before there was a space: its id is part of every item's additional data.
                if sm.space_id.is_none() && !queued(p, |x| matches!(x, Purpose::Space { .. }))? {
                    queue(p, "GET", "/mls/space".into(), None, Purpose::Space { then: SpaceThen::Refresh })?;
                }
                // A linked device (it has the backup key) reads the history from the backup.
                if mem.secrets.is_some() && !queued(p, |x| matches!(x, Purpose::Backups))? {
                    queue(p, "GET", "/items/backups".into(), None, Purpose::Backups)?;
                }
                Ok(())
            }
            Err(MlsError::Refused(r)) => note(p, true, format!("a Welcome was refused: {r}")),
            Err(e) => note(p, true, format!("a Welcome didn't open: {e}")),
        };
    }
    let Some(mut space) = load_space(p, sm)? else {
        // Rejoining (phase 6a): what came for the old group can't be read; the others send it again.
        if sm.healing || sm.heal_due {
            return Ok(());
        }
        return note(p, true, "a message for a space this device isn't in".into());
    };
    // A message from an epoch this device never reached: a commit was lost (or refused) on the way.
    // It can't be read here; the device rejoins once the inbox is read (phase 6a, §12.3).
    if Space::message_epoch(body).is_some_and(|epoch| epoch > space.epoch()) {
        if !sm.heal_due {
            sm.heal_due = true;
            save(p, "space", sm)?;
        }
        return Ok(());
    }
    match space.process(p, body) {
        Ok(Incoming::Application { sender, data }) => handle_app(p, mem, sm, &me, sender, &data)?,
        Ok(Incoming::Commit { committer, joined, removed, removed_self, away, restored, .. }) => {
            let own_id = me.device_id.clone().unwrap_or_default();
            if removed_self && away.iter().any(|m| m.device_id == own_id) {
                // Removed for being away (phase 6c): this device was unopened for a month. It is
                // still signed in, so it rejoins as itself (self-heal, §12.3).
                sm.heal_due = true;
                save(p, "space", sm)?;
                return note(p, false, "this device was away for 30 days: it rejoins the space".into());
            }
            if removed_self {
                sm.removed = true;
                save(p, "space", sm)?;
                return note(p, false, "this device was removed from the space".into());
            }
            if let Some(r) = restored {
                let accounts = space.accounts();
                sm.accounts = Some((Bytes(accounts.a.to_vec()), Bytes(accounts.b.to_vec())));
                if r.new_key.as_slice() != me.account_key.0.as_slice() {
                    // One of this person's own devices restored the partner, after checking the
                    // new key in person.
                    let own_committer = committer.account_key.as_slice() == me.account_key.0.as_slice();
                    let partner_id = joined.first().map(|m| m.account_id.clone()).or_else(|| sm.partner.as_ref().map(|x| x.account_id.clone())).unwrap_or_default();
                    sm.partner = Some(Partner { account_id: partner_id, account_key: Bytes(r.new_key.to_vec()) });
                    sm.pending_partner_key = None;
                    sm.verified = own_committer;
                    sm.verified_by_partner = false;
                    sm.safety_changed = !own_committer;
                }
                save(p, "space", sm)?;
                note(p, false, "your partner's space was restored on their new phone".into())?;
            }
            // A device that rejoined as itself (phase 6a, §12.3) leaves and joins in one external
            // commit: the same device, not a new one, so neither side posts a notice. The same
            // device means the same signature key too (QC6 F1): a new key under an old id is noted.
            let same = |x: &Member, y: &Member| x.same_device(y);
            for m in joined.iter().filter(|m| !removed.iter().any(|r| same(r, m))) {
                // A device removed for being away, back as itself (phase 6c): no notice.
                if let Some(at) = sm.away_gone.iter().position(|g| g.is(m)) {
                    sm.away_gone.remove(at);
                    save(p, "space", sm)?;
                    continue;
                }
                note(p, false, format!("a device joined: {} ({})", m.device_id, m.account_id))?;
            }
            for m in removed.iter().filter(|r| !joined.iter().any(|m| same(r, m))) {
                if away.iter().any(|a| same(a, m)) {
                    if !sm.away_gone.iter().any(|g| g.is(m)) {
                        sm.away_gone.push(KnownDevice::of(m));
                        save(p, "space", sm)?;
                    }
                    note(p, false, format!("a device was removed after 30 days away: {} ({})", m.device_id, m.account_id))?;
                    continue;
                }
                note(p, false, format!("a device was removed: {} ({})", m.device_id, m.account_id))?;
            }
            let _ = committer;
        }
        Ok(Incoming::Proposal { sender }) => {
            // A device signing itself out: one of its own account's devices commits it, or the
            // partner's when it was the last one.
            let own = sender.account_key.as_slice() == me.account_key.0.as_slice();
            let siblings = space.members().iter().filter(|m| m.account_key == sender.account_key && m.device_id != sender.device_id).count();
            if own || siblings == 0 {
                push_op(p, Op::Commit { op: CommitOp::Update }, false)?;
            }
        }
        Ok(Incoming::Refused(w)) => note(p, true, format!("refused in epoch {}: {}", w.epoch, w.refusal))?,
        Ok(Incoming::Own) => {}
        Err(e) => note(p, true, format!("a message didn't process: {e}"))?,
    }
    Ok(())
}

/// Applies one item view from the server (`GET /items/:id` or a change): opens it, records a
/// hold, or drops a deleted or viewed one.
fn apply_view(p: &Provider, sm: &SpaceMeta, me: &Identity, view: &Value) -> Result<()> {
    let Some(id) = view.get("id").and_then(Value::as_str) else { return Ok(()) };
    let Some(mut record) = item(p, id)? else { return Ok(()) };
    if view.get("deleted") == Some(&Value::Bool(true)) {
        return items::delete_here(p, me, &mut record);
    }
    // Hidden on this device ("hide for me"): it stays away, whatever version comes.
    if record.state == ItemState::Hidden {
        return Ok(());
    }
    if view.get("viewed") == Some(&Value::Bool(true)) {
        return tombstone(p, &mut record, ItemState::Viewed);
    }
    let author = view.get("author").cloned().unwrap_or_default();
    let (server_account, server_device) = (str_field(&author, "userId").unwrap_or_default(), str_field(&author, "deviceId").unwrap_or_default());
    let version = view.get("version").and_then(Value::as_u64).unwrap_or(0);
    if record.author_account.is_empty() {
        record.author_account = server_account;
        record.author_device = server_device;
        record.mine = record.author_account == me.account_id;
        record.view_once = view.get("viewOnce") == Some(&Value::Bool(true));
    } else if server_account != record.author_account || (version == u64::from(record.version) && server_device != record.author_device) {
        // The author this device was told (by the key's MLS sender, or a restore's key list) isn't
        // the one the server recorded for the upload: refused and dropped, never opened (QC F2).
        tombstone(p, &mut record, ItemState::Deleted)?;
        return note(p, true, format!("item {id}: its author doesn't match the server's record, so it wasn't opened"));
    }
    if let Some(at) = view.get("visibleAt").and_then(Value::as_str).and_then(parse_iso8601) {
        record.visible_at = Some(at);
    }
    if view.get("held") != Some(&Value::Bool(true)) && record.state == ItemState::Waiting && version == u64::from(record.version) {
        if let (Ok(ct), Ok(cm)) = (b64_field(view, "ciphertext"), b64_field(view, "commitment")) {
            if let Err(e) = open_record(sm, &mut record, &ct, &cm) {
                note(p, true, format!("an item didn't open: {e}"))?;
            }
        }
    }
    put_item(p, &record)?;
    if record.state == ItemState::Open {
        items::drop_orphan(p, me, &mut record)?;
    }
    Ok(())
}

/// One page of the inbox (`GET /mls/inbox`, or a catch-up's). `later`: its acks go with the next
/// catch-up instead of a request of their own.
fn read_inbox(p: &Provider, mem: &Mem, value: &Value, later: bool) -> Result<()> {
    let mut sm = space_meta(p)?;
    // The exact entries read (phase 5d, QC F1): the server deletes those and only those, so
    // an entry it hadn't committed yet when this page was read stays for the next one.
    let mut read = Vec::new();
    for m in value.get("messages").and_then(Value::as_array).cloned().unwrap_or_default() {
        let seq = m.get("seq").and_then(Value::as_u64).unwrap_or(0);
        if seq > 0 {
            read.push(seq);
        }
        if seq <= sm.last_seq {
            continue;
        }
        let kind = str_field(&m, "kind").unwrap_or_default();
        match b64_field(&m, "body") {
            Ok(body) => process_entry(p, mem, &mut sm, &kind, &body)?,
            Err(_) => note(p, true, "a malformed inbox entry".into())?,
        }
        sm = SpaceMeta { last_seq: seq, ..space_meta(p)? };
        save(p, "space", &sm)?;
        if sm.removed {
            break;
        }
    }
    if later {
        fast::ack_later(p, &read)?;
    } else if !read.is_empty() {
        queue(p, "POST", "/mls/inbox/ack".into(), Some(json!({ "seqs": read })), Purpose::Plain)?;
    }
    if value.get("more") == Some(&Value::Bool(true)) {
        queue(p, "GET", "/mls/inbox".into(), None, Purpose::Inbox)?;
    } else {
        // Read to the end (phase 6a, §12.3). The server's epoch was read before its entries,
        // so every commit that moved the space there has now been through here: a device
        // still behind it missed one (lost, refused, or dropped after 30 days) and rejoins.
        let mut sm = space_meta(p)?;
        sm.inbox_read_at = now();
        let space = load_space(p, &sm)?;
        let settled = !sm.closed && !sm.removed && !sm.restoring && sm.group_id.is_some() && !group_busy(p, &space)?;
        if let (true, Some(server)) = (settled, value.get("epoch").and_then(Value::as_u64)) {
            match &space {
                Some(s) if s.epoch() >= server => {
                    if !sm.heal_due {
                        sm.in_step_at = now();
                    }
                }
                _ if server > 0 => sm.heal_due = true,
                _ => {}
            }
        }
        // The weekly Update of this device's own leaf (phase 6b), once it's in step.
        let leaf_due = match &space {
            Some(s) if settled && !sm.heal_due && s.epoch() >= value.get("epoch").and_then(Value::as_u64).unwrap_or(0) => leaf_update_due(&mut sm, s),
            _ => false,
        };
        save(p, "space", &sm)?;
        if sm.heal_due && settled {
            start_heal(p, &mut sm)?;
        } else if leaf_due && !load_or::<Vec<Op>>(p, "ops")?.iter().any(|o| matches!(o, Op::Commit { .. })) {
            push_op(p, Op::Commit { op: CommitOp::Update }, false)?;
        }
    }
    Ok(())
}

/// Whether an item the server holds has no key here for its version (request 565): somebody else's
/// device wrote it, it is live, and this device knows nothing of it or an older version. Held ones
/// count: a letter must open on its day.
fn missing_key(p: &Provider, me: &Identity, view: &Value) -> Result<Option<Missing>> {
    let gone = |field: &str| view.get(field) == Some(&Value::Bool(true));
    let (Some(id), Some(version)) = (view.get("id").and_then(Value::as_str), view.get("version").and_then(Value::as_u64)) else { return Ok(None) };
    if gone("deleted") || gone("viewed") {
        return Ok(None);
    }
    let author = view.get("author").cloned().unwrap_or_default();
    if str_field(&author, "deviceId") == me.device_id {
        return Ok(None);
    }
    // A person's other devices never keep their own view-once items.
    if gone("viewOnce") && str_field(&author, "userId").as_deref() == Some(me.account_id.as_str()) {
        return Ok(None);
    }
    let changed = view.get("updatedAt").and_then(Value::as_str).and_then(parse_iso8601).unwrap_or_else(now);
    let missing = Missing { id: id.into(), version: version as u32, changed };
    Ok(still_missing(p, &missing)?.then_some(missing))
}

fn still_missing(p: &Provider, m: &Missing) -> Result<bool> {
    Ok(match item(p, &m.id)? {
        None => true,
        Some(r) => !matches!(r.state, ItemState::Deleted | ItemState::Viewed | ItemState::Hidden) && (r.key.is_none() || r.version < m.version),
    })
}

/// One page of the look for missing keys (request 565). A key that was on its way to a lost device
/// is in no backup, and nobody sends it again by itself. After the last page the space's devices are
/// asked once, as after a rejoin (`KeysWanted`: no push, no notice), and only when something is
/// missing. Never in an ordinary sync: there an item can come before its key, and one whose author's
/// device is gone would be asked for for ever.
fn read_look(p: &Provider, value: &Value, mut missing: Vec<Missing>) -> Result<()> {
    let me = identity(p)?;
    let sm = space_meta(p)?;
    for view in value.get("items").and_then(Value::as_array).cloned().unwrap_or_default() {
        // What is open here at this version is left alone: a phone in use looks too.
        let here = view.get("id").and_then(Value::as_str).map(|id| item(p, id)).transpose()?.flatten();
        let current = here.is_some_and(|r| r.state == ItemState::Open && Some(u64::from(r.version)) == view.get("version").and_then(Value::as_u64));
        if !current || view.get("deleted").is_some() || view.get("viewed").is_some() {
            apply_view(p, &sm, &me, &view)?;
        }
        missing.extend(missing_key(p, &me, &view)?);
    }
    let cursor = value.get("cursor").and_then(Value::as_u64).unwrap_or(0);
    if value.get("more") == Some(&Value::Bool(true)) {
        return queue(p, "GET", format!("/items/changes?since={cursor}"), None, Purpose::Look { missing }).map(drop);
    }
    let mut sm = space_meta(p)?;
    sm.items_cursor = cursor.max(sm.items_cursor);
    sm.looked = true;
    save(p, "space", &sm)?;
    if sm.closed || sm.removed {
        return Ok(());
    }
    // Older than the inbox's 30 days: nobody sends those again, so they don't widen the question.
    let reach = now() - INBOX_DAYS * 86_400;
    let mut oldest: Option<i64> = None;
    for m in missing.iter().filter(|m| m.changed >= reach) {
        // Its key may have come while the pages did.
        if still_missing(p, m)? {
            oldest = Some(oldest.map_or(m.changed, |o| o.min(m.changed)));
        }
    }
    match oldest {
        Some(at) => push_op(p, Op::Notice { message: AppMessage::KeysWanted { since: at - LOOK_MARGIN_SECS } }, false),
        None => Ok(()),
    }
}

/// One page of item changes (`GET /items/changes`, or a catch-up's).
fn read_changes(p: &Provider, value: &Value) -> Result<()> {
    let me = identity(p)?;
    let mut sm = space_meta(p)?;
    for view in value.get("items").and_then(Value::as_array).cloned().unwrap_or_default() {
        apply_view(p, &sm, &me, &view)?;
    }
    // A live event or an answer may have moved it on meanwhile: never back, except to zero, which a
    // restore asks for before it reads from the start.
    let cursor = value.get("cursor").and_then(Value::as_u64).unwrap_or(sm.items_cursor);
    sm.items_cursor = cursor.max(sm.items_cursor);
    save(p, "space", &sm)?;
    if value.get("more") == Some(&Value::Bool(true)) {
        queue(p, "GET", format!("/items/changes?since={cursor}"), None, Purpose::Changes)?;
    }
    Ok(())
}

/// The server has `count` of this device's one-time key packages left: more go when they run low.
fn top_up_key_packages(p: &Provider, count: u64) -> Result<()> {
    if count >= KEY_PACKAGES_LOW {
        return Ok(());
    }
    let (_, device) = device(p)?;
    let mut kps = Vec::new();
    for _ in count..ilov3u_mls::KEY_PACKAGE_COUNT as u64 {
        kps.push(b64::encode(&device.key_package(p)?.tls_serialize_detached().map_err(|_| CoreError::Format("key package".into()))?));
    }
    queue(p, "POST", "/mls/key-packages".into(), Some(json!({ "keyPackages": kps })), Purpose::Plain)?;
    Ok(())
}

fn json_body(body: &[u8]) -> Value {
    serde_json::from_slice(body).unwrap_or(Value::Null)
}

fn dispatch(p: &Provider, mem: &mut Mem, entry: Entry, status: u16, body: &[u8]) -> Result<()> {
    let ok = (200..300).contains(&status);
    let value = json_body(body);
    if status == 403 && value.get("error").and_then(Value::as_str) == Some("revoked") {
        let mut sm = space_meta(p)?;
        if !sm.removed {
            sm.removed = true;
            save(p, "space", &sm)?;
            note(p, false, "this device was signed out".into())?;
        }
        return Ok(());
    }
    match entry.purpose {
        Purpose::Plain | Purpose::KeyMessage { .. } => {
            if !ok {
                note(p, true, format!("{} {} answered {status}", entry.method, entry.path))?;
            }
        }
        Purpose::AccountKey { .. } => {
            if ok {
                forget(p, "start_over_reauth")?;
            } else {
                note(p, true, format!("{} {} answered {status}", entry.method, entry.path))?;
            }
        }
        Purpose::Backup => {
            if !ok && !matches!(status, 404 | 409 | 410) {
                note(p, true, format!("a key backup answered {status}"))?;
            }
        }
        Purpose::Space { then } => {
            if !ok {
                // Signed up and not paired yet: there's no space to refresh.
                if status == 403 && value.get("error").and_then(Value::as_str) == Some("no_space") && matches!(then, SpaceThen::Refresh) {
                    return Ok(());
                }
                return note(p, true, format!("the space's state answered {status}"));
            }
            let mut sm = space_meta(p)?;
            sm.space_id = str_field(&value, "spaceId");
            save(p, "space", &sm)?;
            match then {
                SpaceThen::Refresh => learn_partner_key(p, &mut sm, &value)?,
                SpaceThen::Restore => {
                    let me = identity(p)?;
                    let (Some(key), true) = (sm.pending_partner_key.clone(), sm.verified) else {
                        return note(p, true, "a restore without a checked safety code".into());
                    };
                    let partner_id = partner_of(p, &sm, &me)?.map(|x| x.account_id).unwrap_or_default();
                    let mut targets = Vec::new();
                    for d in value.get("devices").and_then(Value::as_array).cloned().unwrap_or_default() {
                        let (Some(id), Ok(cert)) = (str_field(&d, "id"), b64_field(&d, "certificate")) else { continue };
                        let Ok(cert) = verify_certificate(&cert) else { continue };
                        if cert.device_id == id && cert.account_key.as_slice() == key.0.as_slice() && (partner_id.is_empty() || cert.account_id == partner_id) {
                            targets.push(id);
                        }
                    }
                    if targets.is_empty() {
                        return note(p, false, "your partner's new phone isn't ready yet".into());
                    }
                    let first = targets[0].clone();
                    let claim = Claim { founding: false, restore: Some(key), remaining: targets, collected: Vec::new() };
                    queue(p, "POST", "/mls/key-packages/claim".into(), Some(json!({ "deviceId": first })), Purpose::Claim { claim })?;
                }
                SpaceThen::Found => {
                    let me = identity(p)?;
                    let partner = sm.partner.clone().ok_or(CoreError::NotReady("no pinned partner"))?;
                    let mut targets = Vec::new();
                    for d in value.get("devices").and_then(Value::as_array).cloned().unwrap_or_default() {
                        let (Some(id), Ok(cert)) = (str_field(&d, "id"), b64_field(&d, "certificate")) else { continue };
                        if Some(&id) == me.device_id.as_ref() {
                            continue;
                        }
                        let Ok(cert) = verify_certificate(&cert) else { continue };
                        let key = cert.account_key.as_slice();
                        if cert.device_id == id && (key == me.account_key.0.as_slice() || key == partner.account_key.0.as_slice()) {
                            targets.push(id);
                        }
                    }
                    if targets.is_empty() {
                        return note(p, true, "the partner has no device to add yet".into());
                    }
                    let first = targets[0].clone();
                    let claim = Claim { founding: true, restore: None, remaining: targets, collected: Vec::new() };
                    queue(p, "POST", "/mls/key-packages/claim".into(), Some(json!({ "deviceId": first })), Purpose::Claim { claim })?;
                }
                SpaceThen::Heal => {
                    // Self-heal (phase 6a, §12.3): the same device, its same signature key, joins
                    // the group again by external commit; OpenMLS removes its old leaf in that
                    // commit. The old group state goes first (the new one takes its group id).
                    if !sm.healing || sm.closed || sm.removed || sm.restoring {
                        return Ok(());
                    }
                    let (_, device) = device(p)?;
                    let Ok(group_info) = b64_field(&value, "groupInfo") else {
                        return heal_failed(p, &mut sm, "the space has no group to rejoin");
                    };
                    let expected = match &sm.accounts {
                        Some((a, b)) => Some(SpaceAccounts::new(key32(a)?, key32(b)?).map_err(MlsError::from)?),
                        None => None,
                    };
                    if let Some(old) = load_space(p, &sm)? {
                        // The members as this device last knew them (QC6 F4): once the rejoin is
                        // accepted, the difference is noted. A retry (the old group already gone)
                        // keeps the first list.
                        sm.heal_members = old.members().iter().map(KnownDevice::of).collect();
                        save(p, "space", &sm)?;
                        old.delete(p)?;
                    }
                    match Space::join_by_external_commit(p, &device, &group_info, expected) {
                        Ok((space, out)) if sm.group_id.as_ref().is_some_and(|g| g.0 == space.group_id()) => {
                            post_commit(p, &out, json!({}), CommitOp::Rejoin)?;
                        }
                        Ok((space, _)) => {
                            space.delete(p)?;
                            heal_failed(p, &mut sm, "the server's group isn't the one this phone was in")?;
                        }
                        Err(e) => heal_failed(p, &mut sm, &e.to_string())?,
                    }
                }
                SpaceThen::Recover => {
                    let (me, device) = device(p)?;
                    let group_info = b64_field(&value, "groupInfo")?;
                    match Space::join_by_external_commit(p, &device, &group_info, None) {
                        Ok((space, out)) => {
                            let accounts = space.accounts();
                            let pinned_ok = sm.partner.as_ref().is_none_or(|x| accounts.contains(&key32(&x.account_key).unwrap_or_default()));
                            if !accounts.contains(&key32(&me.account_key)?) {
                                space.delete(p)?;
                                return note(p, true, "the space's account keys aren't the ones this device expected".into());
                            }
                            if !pinned_ok {
                                // The partner started over since the vault was sealed (and was
                                // restored): their new key, unchecked until the two check again.
                                // If the vault's pin had been checked, nothing is sent until the new
                                // one is too (QC F6): a server could have stood up a group with a
                                // key of its own. If it hadn't, the banner says so, as before.
                                let pin_was_checked = sm.verified;
                                let other = accounts.other(&key32(&me.account_key)?).ok_or(CoreError::NotReady("no partner"))?;
                                sm.partner = Some(Partner { account_id: String::new(), account_key: Bytes(other.to_vec()) });
                                sm.verified = false;
                                sm.safety_changed = true;
                                sm.sends_held = pin_was_checked;
                                if pin_was_checked {
                                    note(p, true, "your partner's key isn't the one you checked before: nothing is sent until you check their safety code together again".into())?;
                                } else {
                                    note(p, false, "your partner's safety code changed since you saved your recovery key: check it together again".into())?;
                                }
                            }
                            sm.group_id = Some(Bytes(space.group_id()));
                            sm.accounts = Some((Bytes(accounts.a.to_vec()), Bytes(accounts.b.to_vec())));
                            sm.removed = false;
                            sm.looked = false;
                            save(p, "space", &sm)?;
                            post_commit(p, &out, json!({}), CommitOp::ExternalJoin)?;
                        }
                        Err(e) => note(p, true, format!("the recovery join failed: {e}"))?,
                    }
                }
            }
        }
        Purpose::Claim { mut claim } => {
            let device_id = claim.remaining.remove(0);
            match (ok, b64_field(&value, "keyPackage")) {
                (true, Ok(kp)) => claim.collected.push((device_id, Bytes(kp))),
                _ => note(p, true, format!("no key package for device {device_id} ({status})"))?,
            }
            if let Some(next) = claim.remaining.first().cloned() {
                queue(p, "POST", "/mls/key-packages/claim".into(), Some(json!({ "deviceId": next })), Purpose::Claim { claim })?;
            } else if !claim.collected.is_empty() {
                let op = if let Some(partner_key) = claim.restore {
                    CommitOp::Restore { partner_key, key_packages: claim.collected }
                } else if claim.founding {
                    CommitOp::Found { group_id: Bytes(random::<32>()?.to_vec()), key_packages: claim.collected }
                } else {
                    CommitOp::Add { key_packages: claim.collected }
                };
                push_op(p, Op::Commit { op }, false)?;
            }
        }
        Purpose::Commit { op } => {
            let sm = space_meta(p)?;
            let space = load_space(p, &sm)?;
            if ok {
                // Every commit of this device's own carries a fresh leaf (force_self_update, or the
                // external join's own): the weekly Update counts from here (phase 6b).
                let mut fresh = space_meta(p)?;
                fresh.leaf_at = now();
                // Devices this commit removed for being away (phase 6c): they may come back.
                // The group still holds them until the commit is confirmed below: keep each one
                // whole (QC6 F1), so only the same device, key and all, comes back unnoticed.
                let away = entry.body.as_deref().map(|b| json_body(b.as_bytes())).and_then(|b| b.get("away").cloned()).unwrap_or(Value::Null);
                let members = space.as_ref().map(|s| s.members()).unwrap_or_default();
                for id in away.as_array().into_iter().flatten().filter_map(Value::as_str) {
                    if let Some(m) = members.iter().find(|m| m.device_id == id) {
                        if !fresh.away_gone.iter().any(|g| g.is(m)) {
                            fresh.away_gone.push(KnownDevice::of(m));
                        }
                    }
                    note(p, false, format!("a device was removed after 30 days away: {id}"))?;
                }
                save(p, "space", &fresh)?;
                match (&op, space) {
                    (CommitOp::ExternalJoin, _) => {
                        note(p, false, "this device rejoined the space with the recovery key".into())?;
                        if !queued(p, |x| matches!(x, Purpose::Backups))? {
                            queue(p, "GET", "/items/backups".into(), None, Purpose::Backups)?;
                        }
                    }
                    (CommitOp::Rejoin, rejoined) => {
                        // Back on the space's epoch, as the same device (no notice anywhere).
                        let mut sm = space_meta(p)?;
                        let since = if sm.in_step_at > 0 { sm.in_step_at } else { now() - INBOX_DAYS * 86_400 };
                        sm.healing = false;
                        sm.heal_due = false;
                        sm.heal_failed_at = 0;
                        sm.heals += 1;
                        sm.in_step_at = now();
                        // What changed in the epochs the rejoin skipped (QC6 F4): a server that
                        // forces a rejoin can't keep a device's join or removal out of view.
                        let before = std::mem::take(&mut sm.heal_members);
                        if let (false, Some(now_in)) = (before.is_empty(), &rejoined) {
                            let after = now_in.members();
                            for m in after.iter().filter(|m| !before.iter().any(|b| b.is(m))) {
                                if let Some(at) = sm.away_gone.iter().position(|g| g.is(m)) {
                                    sm.away_gone.remove(at);
                                    continue;
                                }
                                note(p, false, format!("a device joined: {} ({})", m.device_id, m.account_id))?;
                            }
                            for b in before.iter().filter(|b| !after.iter().any(|m| b.is(m))) {
                                note(p, false, format!("a device was removed: {} ({})", b.device_id, b.account_id))?;
                            }
                        }
                        // The item keys this person's devices learned meanwhile: the key backup
                        // (it needs the backup key, so an extension leaves it to the app).
                        sm.heal_backups = mem.secrets.is_none();
                        save(p, "space", &sm)?;
                        if mem.secrets.is_some() && !queued(p, |x| matches!(x, Purpose::Backups))? {
                            queue(p, "GET", "/items/backups".into(), None, Purpose::Backups)?;
                        }
                        // The keys sent while it was away never reached it: every device sends
                        // its own again, and so does this one (they may not have reached the others).
                        push_op(p, Op::Notice { message: AppMessage::KeysWanted { since } }, false)?;
                        send_own_keys_again(p, since)?;
                    }
                    (_, Some(mut s)) => {
                        s.confirm_commit(p)?;
                        if let CommitOp::Restore { partner_key, .. } = &op {
                            finish_restore(p, partner_key)?;
                        }
                    }
                    (_, None) => {}
                }
            } else if status == 409 {
                match (op, space) {
                    (CommitOp::ExternalJoin, s) => {
                        if let Some(s) = s {
                            s.delete(p)?;
                        }
                        let mut sm = sm;
                        sm.group_id = None;
                        save(p, "space", &sm)?;
                        queue(p, "GET", "/mls/space".into(), None, Purpose::Space { then: SpaceThen::Recover })?;
                    }
                    (CommitOp::Rejoin, s) => {
                        // Someone committed first: rejoin from the newer GroupInfo.
                        if let Some(s) = s {
                            s.delete(p)?;
                        }
                        if !queued(p, |x| matches!(x, Purpose::Space { then: SpaceThen::Heal }))? {
                            queue(p, "GET", "/mls/space".into(), None, Purpose::Space { then: SpaceThen::Heal })?;
                        }
                    }
                    (CommitOp::Found { .. }, s) => {
                        if let Some(s) = s {
                            s.delete(p)?;
                        }
                        let mut sm = sm;
                        sm.group_id = None;
                        save(p, "space", &sm)?;
                        note(p, true, "the space already has a group".into())?;
                    }
                    (op, s) => {
                        if let Some(mut s) = s {
                            s.discard_commit(p)?;
                        }
                        push_op(p, Op::Commit { op }, true)?;
                        if !queued(p, |x| matches!(x, Purpose::Inbox))? {
                            queue(p, "GET", "/mls/inbox".into(), None, Purpose::Inbox)?;
                        }
                    }
                }
            } else if matches!(op, CommitOp::Rejoin) {
                // The rejoin's group state is for an epoch the server never moved to.
                if let Some(s) = space {
                    s.delete(p)?;
                }
                heal_failed(p, &mut space_meta(p)?, &format!("the rejoin was turned away ({status})"))?;
            } else {
                if let (false, Some(mut s)) = (matches!(op, CommitOp::ExternalJoin), space) {
                    s.discard_commit(p)?;
                }
                note(p, true, format!("a commit was turned away ({status})"))?;
            }
        }
        Purpose::Inbox => {
            if !ok {
                return note(p, true, format!("the inbox answered {status}"));
            }
            read_inbox(p, mem, &value, false)?;
        }
        Purpose::Send { .. } | Purpose::Remove { .. } => fast::sent(p, mem, &entry, status, &value)?,
        Purpose::Sync => fast::synced(p, mem, &entry, status, &value)?,
        Purpose::Locations => {
            if !ok {
                return note(p, true, format!("locations answered {status}"));
            }
            let (me, _) = device(p)?;
            let sm = space_meta(p)?;
            let rows = value.get("locations").and_then(Value::as_array).cloned().unwrap_or_default();
            let mut l = location::load(p)?;
            let own_device = me.device_id.clone().unwrap_or_default();
            let before = l.clone();
            l.entries.retain_mut(|e| {
                if e.device == own_device {
                    return true;
                }
                // The server's row is gone (24 hours, or distance turned off): so is the location.
                let Some(row) = rows.iter().find(|r| r.get("deviceId").and_then(Value::as_str) == Some(e.device.as_str())) else { return false };
                if e.body.is_some() {
                    return true;
                }
                let (Ok(ct), Ok(cm)) = (b64_field(row, "ciphertext"), b64_field(row, "commitment")) else { return true };
                let mut record = ItemRecord {
                    id: location::item_id(&e.device),
                    version: e.v,
                    key: Some(e.k.clone()),
                    ct_hash: Some(e.h.clone()),
                    author_account: e.account.clone(),
                    author_device: e.device.clone(),
                    kind: None,
                    body: None,
                    media: None,
                    visible_at: None,
                    view_once: false,
                    teaser: None,
                    state: ItemState::Waiting,
                    mine: e.mine,
                    created_at: e.at,
                    sealed_at: None,
                    updated_at: e.at,
                    place: None,
                };
                // A newer row than this key (its message still on the way) opens next time.
                if open_record(&sm, &mut record, &ct, &cm).is_ok() && record.kind.as_deref() == Some(items::LOCATION) {
                    e.body = record.body;
                }
                true
            });
            location::save(p, &l)?;
            if location::prune(p, &me.account_id)?.entries != before.entries {
                fast::note_place_changed(p)?;
            }
        }
        Purpose::Changes => {
            if !ok {
                return note(p, true, format!("item changes answered {status}"));
            }
            read_changes(p, &value)?;
        }
        Purpose::Look { missing } => {
            // Turned away: the next sync starts it over.
            if !ok {
                return note(p, true, format!("the look for missing keys answered {status}"));
            }
            read_look(p, &value, missing)?;
        }
        Purpose::Fetch { id } => {
            let me = identity(p)?;
            let sm = space_meta(p)?;
            let error = value.get("error").and_then(Value::as_str);
            match status {
                200 => apply_view(p, &sm, &me, &value)?,
                403 if error == Some("held") => apply_refusal(p, &me, &id, "held", value.get("visibleAt").and_then(Value::as_str))?,
                410 => apply_refusal(p, &me, &id, if error == Some("viewed") { "viewed" } else { "deleted" }, None)?,
                _ => {}
            }
        }
        Purpose::FetchMany { .. } => {
            if !ok {
                return note(p, true, format!("a fetch of several items answered {status}"));
            }
            // Ids it didn't answer (added after it was sent) are asked for again by the next sync.
            let me = identity(p)?;
            let sm = space_meta(p)?;
            for view in value.get("items").and_then(Value::as_array).cloned().unwrap_or_default() {
                apply_view(p, &sm, &me, &view)?;
            }
            for refusal in value.get("refused").and_then(Value::as_array).cloned().unwrap_or_default() {
                if let (Some(id), Some(error)) = (str_field(&refusal, "id"), str_field(&refusal, "error")) {
                    apply_refusal(p, &me, &id, &error, refusal.get("visibleAt").and_then(Value::as_str))?;
                }
            }
        }
        Purpose::BackupMany { .. } => {
            if !ok {
                return note(p, true, format!("key backups answered {status}"));
            }
            for result in value.get("results").and_then(Value::as_array).cloned().unwrap_or_default() {
                let s = result.get("status").and_then(Value::as_u64).unwrap_or(0);
                if !(200..300).contains(&s) && !matches!(s, 404 | 409 | 410) {
                    note(p, true, format!("a key backup answered {s}"))?;
                }
            }
        }
        Purpose::PutItem { id, version, inline } => {
            if ok {
                let ct = if inline {
                    entry.body.as_deref().map(|b| json_body(b.as_bytes())).and_then(|b| b64_field(&b, "ciphertext").ok()).map(Bytes)
                } else {
                    None
                };
                // Children (reactions, opened marks) never ask for a push, but a letter's opened mark
                // (2l, items::asks_for_push); a new jar note joins its owner's jar on the server (the
                // release time is its visible-at).
                let record = item(p, &id)?;
                let kind = record.as_ref().and_then(|r| r.kind.clone());
                let sealed_body = record.as_ref().and_then(|r| r.body.as_deref()).map(|b| json_body(b.as_bytes())).unwrap_or(Value::Null);
                let push = version == 1 && items::asks_for_push(kind.as_deref(), &sealed_body);
                push_op(p, Op::SendKey { id: id.clone(), version, inline: ct, push }, false)?;
                backup(p, mem, &id, version)?;
                if version == 1 && kind.as_deref() == Some(items::JAR) {
                    queue(p, "PUT", format!("/jars/notes/{id}"), None, Purpose::Plain)?;
                }
            } else {
                note(p, true, format!("an item wasn't stored ({status})"))?;
            }
        }
        Purpose::Vault => {
            let Some(rec) = mem.recovery.take() else { return Ok(()) };
            if !ok {
                return note(p, true, format!("no vault to recover from ({status})"));
            }
            let sealed = b64_field(&value, "sealed")?;
            let secret = recovery::parse(&rec.code)?;
            let contents = vault::open_vault(&secret, &rec.account_id, &sealed)?;
            let secrets = AccountSecrets {
                account_seed: Zeroizing::new(contents.account_key),
                backup_key: Zeroizing::new(contents.backup_key),
            };
            unlock(p, mem, &rec.account_id, secrets)?;
            let mut sm = space_meta(p)?;
            if let Some(key) = contents.partner_account_key {
                sm.partner = Some(Partner { account_id: String::new(), account_key: Bytes(key.to_vec()) });
            }
            sm.verified = contents.partner_verified;
            save(p, "space", &sm)?;
            certify(p, mem, &rec.device_id)?;
            queue(p, "GET", "/mls/space".into(), None, Purpose::Space { then: SpaceThen::Recover })?;
        }
        Purpose::Backups => {
            if !ok {
                return note(p, true, format!("the key backup answered {status}"));
            }
            let secrets = mem.secrets.as_ref().ok_or(CoreError::Locked)?;
            let t = now();
            for b in value.get("backups").and_then(Value::as_array).cloned().unwrap_or_default() {
                let (Some(id), Some(version), Ok(record)) =
                    (str_field(&b, "itemId"), b.get("version").and_then(Value::as_u64), b64_field(&b, "record"))
                else {
                    continue;
                };
                let version = version as u32;
                if item(p, &id)?.is_some_and(|r| r.version >= version) {
                    continue;
                }
                match unwrap_item_key(&secrets.backup_key, &id, version, &record) {
                    Ok(key) => put_item(
                        p,
                        &ItemRecord {
                            id,
                            version,
                            key: Some(Bytes(key.to_vec())),
                            ct_hash: None,
                            author_account: String::new(),
                            author_device: String::new(),
                            kind: None,
                            body: None,
                            media: None,
                            visible_at: None,
                            view_once: false,
                            teaser: None,
                            state: ItemState::Waiting,
                            mine: false,
                            created_at: t,
                            sealed_at: None,
                            updated_at: t,
                            place: None,
                        },
                    )?,
                    Err(e) => note(p, true, format!("a backup record didn't open: {e}"))?,
                }
            }
            let mut sm = space_meta(p)?;
            if !sm.looked {
                return queue(p, "GET", "/items/changes?since=0".into(), None, Purpose::Look { missing: Vec::new() }).map(drop);
            }
            sm.items_cursor = 0;
            save(p, "space", &sm)?;
            queue(p, "GET", "/items/changes?since=0".into(), None, Purpose::Changes)?;
        }
        Purpose::KeyPackageCount => {
            if let (true, Some(count)) = (ok, value.get("count").and_then(Value::as_u64)) {
                top_up_key_packages(p, count)?;
            }
        }
    }
    Ok(())
}

fn unlock(p: &Provider, mem: &mut Mem, account_id: &str, secrets: AccountSecrets) -> Result<()> {
    let key = secrets.account_key();
    match load::<Identity>(p, "identity")? {
        Some(existing) if existing.account_id != account_id || existing.account_key.0.as_slice() != key.as_slice() => {
            return Err(CoreError::NotAllowed("this device belongs to another account"));
        }
        Some(_) => {}
        None => save(p, "identity", &Identity { account_id: account_id.into(), account_key: Bytes(key.to_vec()), device_id: None, certificate: None })?,
    }
    mem.secrets = Some(secrets);
    flush_backlog(p, mem)
}

fn certify(p: &Provider, mem: &Mem, device_id: &str) -> Result<()> {
    certify_as(p, mem, device_id, false)
}

/// Certifies this device; `start_over` replaces the account's key on the server (the account's
/// other devices, key backups and vault go with it).
fn certify_as(p: &Provider, mem: &Mem, device_id: &str, start_over: bool) -> Result<()> {
    let secrets = mem.secrets.as_ref().ok_or(CoreError::Locked)?;
    let mut me = identity(p)?;
    if let Some(existing) = &me.device_id {
        if existing != device_id {
            return Err(CoreError::NotAllowed("this device is already certified under another id"));
        }
    }
    let device = Device::create(p, &secrets.account_seed, &me.account_id, device_id, now() as u64)?;
    me.device_id = Some(device_id.into());
    me.certificate = Some(Bytes(device.certificate()));
    save(p, "identity", &me)?;
    let tls = |kp: &ilov3u_mls::openmls::prelude::KeyPackage| {
        kp.tls_serialize_detached().map(|b| b64::encode(&b)).map_err(|_| CoreError::Format("key package".into()))
    };
    let mut kps = device.key_packages(p)?;
    let last = kps.pop().expect("the last-resort key package");
    let one_time = kps.iter().map(tls).collect::<Result<Vec<_>>>()?;
    let mut key_body = json!({ "accountKey": b64::encode(&me.account_key.0) });
    if start_over {
        key_body["startOver"] = json!(true);
    }
    queue(p, "PUT", "/mls/account-key".into(), Some(key_body), Purpose::AccountKey { start_over })?;
    queue(
        p,
        "POST",
        "/mls/devices".into(),
        Some(json!({ "deviceId": device_id, "certificate": b64::encode(&device.certificate()), "signatureKey": b64::encode(&device.cert.device_key) })),
        Purpose::Plain,
    )?;
    queue(p, "POST", "/mls/key-packages".into(), Some(json!({ "keyPackages": one_time, "lastResort": tls(&last)? })), Purpose::Plain)?;
    queue(p, "GET", "/mls/space".into(), None, Purpose::Space { then: SpaceThen::Refresh })?;
    Ok(())
}

/// The media read and write size: one plaintext chunk.
const MEDIA_IO: usize = media::CHUNK_LEN;

fn seal_stream(key: &[u8; 32], input: &Path, output: &Path) -> Result<([u8; 32], u64, u64)> {
    use std::io::{Read, Write};
    let mut file = std::fs::File::open(input)?;
    let len = file.metadata()?.len();
    let mut sealer = media::Sealer::new(key, len)?;
    let mut out = std::io::BufWriter::with_capacity(MEDIA_IO, std::fs::File::create(output)?);
    let mut buf = Zeroizing::new(vec![0u8; MEDIA_IO]);
    let mut sealed = Vec::with_capacity(media::SEALED_CHUNK_LEN);
    loop {
        let n = file.read(&mut buf)?;
        if n == 0 {
            break;
        }
        sealer.write(&buf[..n], &mut sealed)?;
        out.write_all(&sealed)?;
        sealed.clear();
    }
    // The padding, a chunk at a time (a 200 MB file gets up to 4 MiB of it).
    while !sealer.finish_chunk(&mut sealed)? {
        out.write_all(&sealed)?;
        sealed.clear();
    }
    out.write_all(&sealed)?;
    sealed.clear();
    let (hash, sealed_len) = sealer.finish(&mut sealed)?;
    out.into_inner().map_err(|e| CoreError::from(e.into_error()))?.sync_all()?;
    Ok((hash, len, sealed_len))
}

fn open_stream(media_ref: &MediaRef, input: &Path, output: &Path) -> Result<()> {
    use std::io::{Read, Write};
    let mut file = std::fs::File::open(input)?;
    let blob_len = file.metadata()?.len();
    if blob_len != media_ref.sealed_size {
        return Err(CoreError::Crypto("the file's size doesn't match".into()));
    }
    let mut opener = media::Opener::new(&key32(&media_ref.key)?, media_ref.size, blob_len)?;
    let mut out = std::io::BufWriter::with_capacity(MEDIA_IO, std::fs::File::create(output)?);
    let mut buf = vec![0u8; MEDIA_IO];
    let mut plain = Zeroizing::new(Vec::with_capacity(media::CHUNK_LEN));
    loop {
        let n = file.read(&mut buf)?;
        if n == 0 {
            break;
        }
        opener.write(&buf[..n], &mut plain)?;
        out.write_all(&plain)?;
        plain.clear();
    }
    let hash = opener.finish()?;
    if hash.as_slice() != media_ref.hash.0.as_slice() {
        return Err(CoreError::Crypto("the file's hash doesn't match".into()));
    }
    out.flush()?;
    Ok(())
}

fn seal_new_version(
    sm: &SpaceMeta,
    me: &Identity,
    id: &str,
    version: u32,
    kind: &str,
    body: &Value,
    media: &Option<Value>,
    at: i64,
) -> Result<([u8; 32], ilov3u_crypto::item::SealedItem)> {
    let key: [u8; 32] = random()?;
    let ctx = ItemContext {
        space_id: sm.space_id.clone().ok_or(CoreError::NotReady("no space"))?,
        item_id: id.into(),
        version,
        author_account: me.account_id.clone(),
        author_device: me.device_id.clone().ok_or(CoreError::NotReady("this device isn't certified"))?,
    };
    let plain = item_plaintext(kind, body, media, at)?;
    Ok((key, seal_item(&key, &ctx, &plain)?))
}

/// An item version's plaintext: `{ kind, body, media, at }`. `at` is the item's send time on the
/// author's clock (phase 5c), the same in every version, so the stats count it on the day it was
/// sent wherever and whenever it's opened. Under PLAIN_FLOOR it also carries `pad`, a run of
/// zeros up to the floor (or just past it), which nothing reads: open_record takes only the named
/// fields, as it has since build 1, so older builds open these items unchanged.
fn item_plaintext(kind: &str, body: &Value, media: &Option<Value>, at: i64) -> Result<Zeroizing<Vec<u8>>> {
    let mut value = json!({ "kind": kind, "body": body, "media": media, "at": at });
    let plain = Zeroizing::new(serde_json::to_vec(&value)?);
    if plain.len() >= PLAIN_FLOOR {
        return Ok(plain);
    }
    // `,"pad":""` is 9 bytes; the zeros make up the rest. 504 to 511 bytes end at 513 to 520,
    // which Padmé rounds to 544 all the same.
    value["pad"] = Value::String("0".repeat(PLAIN_FLOOR.saturating_sub(plain.len() + 9)));
    Ok(Zeroizing::new(serde_json::to_vec(&value)?))
}

/// Queues an item version (fast::queue_send). `push`: the partner hears of it (items::asks_for_push).
#[allow(clippy::too_many_arguments)]
fn queue_put(p: &Provider, id: &str, version: u32, ct: &[u8], cm: &[u8; 32], visible_at: Option<i64>, view_once: bool, media: &Option<Value>, push: bool) -> Result<()> {
    let mut body = json!({
        "version": version,
        "ciphertext": b64::encode(ct),
        "commitment": b64::encode(cm),
        "paddedSize": ct.len().saturating_sub(16),
    });
    if let Value::Object(map) = &mut body {
        if let Some(at) = visible_at {
            map.insert("visibleAt".into(), json!(iso8601(at)));
        }
        if view_once {
            map.insert("viewOnce".into(), json!(true));
        }
        // The stored files the item's media names: the server attaches them to the item, so they
        // go when it goes (it never sees their keys, which are in the ciphertext).
        let objects = items::media_objects(media);
        if !objects.is_empty() {
            map.insert("media".into(), json!(objects));
        }
    }
    let inline = visible_at.is_none() && ct.len() <= INLINE_MAX;
    fast::queue_send(p, id, version, body, inline, push)
}

/// The shape checks of the kinds that have one (phase 5a): a chat message, a named signal, and a
/// signal that carries its own words.
fn check_body(kind: &str, body: &Value) -> Result<()> {
    match kind {
        items::CHAT => items::check_chat(body),
        items::SIGNAL_KIND => items::check_signal_kind(body),
        items::SIGNAL if body.get("name").is_some() => items::check_signal_kind(body),
        items::PIN | items::SONG | items::COMMENT | items::SHRINE_NOTICE => items::check_shrine(kind, body),
        items::MOOD => items::check_mood(body),
        items::FEELING_NOTE => items::check_feeling_note(body),
        items::DISTANCE => items::check_distance(body),
        items::STATUS => items::check_status(body),
        items::PLAY => items::check_play(body),
        items::MILESTONE => items::check_milestone(body),
        items::US_TITLE => items::check_us_title(body),
        items::PET => items::check_pet(body),
        items::PET_CARE => items::check_pet_care(body),
        items::DAY_ANSWER => items::check_day_answer(body),
        items::ASK => items::check_ask(body),
        items::STREAK_FIX => items::check_streak_fix(body),
        items::SCREEN => items::check_screen(body),
        items::LOCATION => Err(CoreError::NotAllowed("a location is shared with share_location")),
        _ => Ok(()),
    }
}

fn send_item(p: &Provider, kind: &str, body: &Value, media: &Option<Value>, visible_at: Option<i64>, view_once: bool) -> Result<String> {
    let me = identity(p)?;
    let sm = space_meta(p)?;
    if sm.group_id.is_none() || sm.removed {
        return Err(CoreError::NotReady("not in a space"));
    }
    if sm.sends_held {
        return Err(CoreError::NotAllowed("check your partner's safety code again before sending"));
    }
    let id = uuid_v4()?;
    let t = now();
    let (key, sealed) = seal_new_version(&sm, &me, &id, 1, kind, body, media, t)?;
    put_item(
        p,
        &ItemRecord {
            id: id.clone(),
            version: 1,
            key: Some(Bytes(key.to_vec())),
            ct_hash: Some(Bytes(sha256(&sealed.ciphertext).to_vec())),
            author_account: me.account_id.clone(),
            author_device: me.device_id.clone().unwrap_or_default(),
            kind: Some(kind.into()),
            body: Some(body.to_string()),
            media: media.as_ref().map(Value::to_string),
            visible_at,
            view_once,
            teaser: None,
            state: ItemState::Open,
            mine: true,
            created_at: t,
            sealed_at: Some(t),
            updated_at: t,
            place: None,
        },
    )?;
    let push = items::asks_for_push(Some(kind), body);
    queue_put(p, &id, 1, &sealed.ciphertext, &sealed.commitment, visible_at, view_once, media, push)?;
    Ok(id)
}

fn edit_item(p: &Provider, id: &str, body: &Value, visible_at: Option<i64>) -> Result<()> {
    let me = identity(p)?;
    let sm = space_meta(p)?;
    if sm.sends_held {
        return Err(CoreError::NotAllowed("check your partner's safety code again before sending"));
    }
    let mut r = item(p, id)?.ok_or(CoreError::NotFound)?;
    if !r.mine || r.author_account != me.account_id {
        return Err(CoreError::NotAllowed("only the author edits an item"));
    }
    if matches!(r.state, ItemState::Deleted | ItemState::Viewed) {
        return Err(CoreError::NotFound);
    }
    let media: Option<Value> = r.media.as_deref().map(serde_json::from_str).transpose()?;
    let version = r.version + 1;
    let kind = r.kind.clone().unwrap_or_default();
    let (key, sealed) = seal_new_version(&sm, &me, id, version, &kind, body, &media, r.created_at)?;
    if let Some(at) = visible_at {
        r.visible_at = (at > now()).then_some(at);
    }
    r.version = version;
    r.sealed_at = Some(r.created_at);
    r.key = Some(Bytes(key.to_vec()));
    r.ct_hash = Some(Bytes(sha256(&sealed.ciphertext).to_vec()));
    r.author_device = me.device_id.clone().unwrap_or_default();
    r.body = Some(body.to_string());
    r.state = ItemState::Open;
    r.updated_at = now();
    put_item(p, &r)?;
    queue_put(p, id, version, &sealed.ciphertext, &sealed.commitment, r.visible_at, r.view_once, &media, false)
}

fn delete_item(p: &Provider, id: &str) -> Result<()> {
    let me = identity(p)?;
    let mut r = item(p, id)?.ok_or(CoreError::NotFound)?;
    if r.author_account != me.account_id {
        return Err(CoreError::NotAllowed("only the author deletes an item; the partner hides it"));
    }
    items::delete_here(p, &me, &mut r)?;
    fast::queue_remove(p, id)
}

/// What a modified client could do, for the tests (`test-hooks`, never in the app's build).
#[cfg(feature = "test-hooks")]
impl Engine {
    /// Seals and uploads a new item whose additional data and local record name `author_account`
    /// and `author_device` instead of this device (the server still records the real uploader).
    /// No key message goes out for it; a restore's key list (finish_restore) carries it.
    #[doc(hidden)]
    pub fn test_send_as(&mut self, kind: &str, json_body: &str, author_account: &str, author_device: &str) -> Result<String> {
        let body: Value = serde_json::from_str(json_body)?;
        tx(&self.provider, |p| {
            let mut me = identity(p)?;
            let sm = space_meta(p)?;
            me.account_id = author_account.into();
            me.device_id = Some(author_device.into());
            let id = uuid_v4()?;
            let t = now();
            let (key, sealed) = seal_new_version(&sm, &me, &id, 1, kind, &body, &None, t)?;
            put_item(
                p,
                &ItemRecord {
                    id: id.clone(),
                    version: 1,
                    key: Some(Bytes(key.to_vec())),
                    ct_hash: Some(Bytes(sha256(&sealed.ciphertext).to_vec())),
                    author_account: author_account.into(),
                    author_device: author_device.into(),
                    kind: Some(kind.into()),
                    body: Some(body.to_string()),
                    media: None,
                    visible_at: None,
                    view_once: false,
                    teaser: None,
                    state: ItemState::Open,
                    mine: false,
                    created_at: t,
                    sealed_at: Some(t),
                    updated_at: t,
                    place: None,
                },
            )?;
            let body = json!({ "version": 1, "ciphertext": b64::encode(&sealed.ciphertext), "commitment": b64::encode(&sealed.commitment), "paddedSize": sealed.ciphertext.len().saturating_sub(16) });
            queue(p, "PUT", format!("/items/{id}"), Some(body), Purpose::Plain)?;
            Ok(id)
        })
    }

    /// Sends any application message (its JSON, as [`AppMessage`] reads it) to the group.
    #[doc(hidden)]
    pub fn test_send_app_message(&mut self, message: &str) -> Result<()> {
        let message: AppMessage = serde_json::from_str(message)?;
        tx(&self.provider, |p| {
            push_op(p, Op::Notice { message }, false)?;
            pump(p)
        })
    }
}

impl Engine {
    /// Opens (or creates) the store in `dir` with the store key.
    pub fn open(dir: &Path, store_key: &[u8; 32]) -> Result<Self> {
        Ok(Engine { provider: Provider::open(dir, store_key)?, mem: Mem::default() })
    }

    /// Everything the app shows about the engine.
    pub fn status(&self) -> Result<Status> {
        tx(&self.provider, |p| {
            let me: Option<Identity> = load(p, "identity")?;
            let sm = space_meta(p)?;
            let space = load_space(p, &sm)?;
            let outbox: Outbox = load_or(p, "outbox")?;
            let notes: Notes = load_or(p, "notes")?;
            Ok(Status {
                account_id: me.as_ref().map(|m| m.account_id.clone()),
                device_id: me.as_ref().and_then(|m| m.device_id.clone()),
                space_id: sm.space_id.clone(),
                joined: space.as_ref().is_some_and(Space::is_active) && !sm.removed,
                removed: sm.removed,
                closed: sm.closed,
                epoch: space.as_ref().map(Space::epoch),
                unlocked: self.mem.secrets.is_some(),
                pending_requests: outbox.entries.len() as u32,
                verified: sm.verified,
                verified_by_partner: sm.verified_by_partner,
                safety_changed: sm.safety_changed,
                can_help_restore: sm.pending_partner_key.is_some()
                    && sm.verified
                    && space.as_ref().is_some_and(Space::is_active)
                    && !sm.removed
                    && !sm.closed,
                restoring: sm.restoring,
                sends_held: sm.sends_held,
                start_over_reauth: load::<bool>(p, "start_over_reauth")?.unwrap_or(false),
                warnings: notes.warnings,
                notices: notes.notices,
            })
        })
    }

    /// The security warnings and notices, cleared once read.
    pub fn take_notes(&mut self) -> Result<Notes> {
        tx(&self.provider, |p| {
            let notes: Notes = load_or(p, "notes")?;
            forget(p, "notes")?;
            Ok(notes)
        })
    }

    // ---------- Account ----------

    /// A new account key and backup key (sign-up). The host keeps them and calls [`Engine::unlock`].
    pub fn create_account_key() -> Result<AccountSecrets> {
        AccountSecrets::generate()
    }

    /// Hands the engine the account's keys (the app, after reading its Keychain). The device
    /// belongs to this account from then on.
    pub fn unlock(&mut self, account_id: &str, secrets: AccountSecrets) -> Result<()> {
        let Engine { provider, mem } = self;
        tx(provider, |p| unlock(p, mem, account_id, secrets))
    }

    /// The account's keys, when this process has them (after unlock, a link or a recovery), for the
    /// host to save in its Keychain.
    pub fn account_secrets(&self) -> Option<AccountSecrets> {
        self.mem.secrets.clone()
    }

    /// Certifies this device under the account key, and queues its registration: the account key,
    /// the device and its certificate, 10 one-time key packages and a last-resort one.
    pub fn certify_device(&mut self, device_id: &str) -> Result<()> {
        let Engine { provider, mem } = self;
        tx(provider, |p| certify(p, mem, device_id))
    }

    /// A new recovery code (28 characters in 7 groups of 4).
    pub fn new_recovery_code() -> Result<String> {
        Ok(recovery::encode(&random()?))
    }

    /// Seals the vault (account key, backup key, the pinned partner key and "verified") with a
    /// recovery code, and queues it for the server.
    pub fn seal_vault(&mut self, recovery_code: &str) -> Result<()> {
        let Engine { provider, mem } = self;
        let secrets = mem.secrets.as_ref().ok_or(CoreError::Locked)?;
        tx(provider, |p| {
            let me = identity(p)?;
            let sm = space_meta(p)?;
            let partner = partner_of(p, &sm, &me)?;
            let contents = vault::VaultContents {
                account_key: *secrets.account_seed,
                backup_key: *secrets.backup_key,
                partner_account_key: partner.as_ref().map(|x| key32(&x.account_key)).transpose()?,
                partner_verified: sm.verified && partner.is_some(),
            };
            let sealed = vault::seal_vault(&*recovery::parse(recovery_code)?, &random()?, &me.account_id, &contents)?;
            queue(p, "PUT", "/mls/vault".into(), Some(json!({ "sealed": b64::encode(&sealed) })), Purpose::Plain)?;
            Ok(())
        })
    }

    /// Opens a vault the host fetched itself, checking the recovery code (the recovery screens).
    pub fn open_vault(account_id: &str, recovery_code: &str, sealed: &[u8]) -> Result<AccountSecrets> {
        let contents = vault::open_vault(&*recovery::parse(recovery_code)?, account_id, sealed)?;
        Ok(AccountSecrets { account_seed: Zeroizing::new(contents.account_key), backup_key: Zeroizing::new(contents.backup_key) })
    }

    // ---------- Pairing ----------

    /// Makes an invite: the link (the secret in its fragment), the invite id, the sealed `card` and
    /// this person's offer (account key and MAC). The app uploads id, card and offer
    /// (`POST /invites`) and sends the link.
    pub fn invite(&mut self, card: &[u8]) -> Result<Invite> {
        tx(&self.provider, |p| {
            let me = identity(p)?;
            let secret: [u8; 16] = random()?;
            save(p, "invite", &PairingSecret { secret: Bytes(secret.to_vec()), inviter: true })?;
            let keys = InviteKeys::derive(&secret);
            let key = key32(&me.account_key)?;
            let mac = keys.account_key_mac(Role::Inviter, &me.account_id, &key)?;
            Ok(Invite {
                link: format!("{INVITE_LINK_BASE}{}", base64url(&secret)),
                invite_id: hex(&keys.invite_id),
                card: keys.seal_card(&random()?, card),
                offer: pairing_message(&me.account_id, &key, &mac)?,
            })
        })
    }

    /// The invite id a link names (what the partner's app fetches: `GET /invites/:id`).
    pub fn invite_id_of(link: &str) -> Result<String> {
        Ok(hex(&InviteKeys::derive(&invite_secret(link)?).invite_id))
    }

    /// Opens the inviter's sealed card with the link's secret.
    pub fn open_invite_card(link: &str, sealed: &[u8]) -> Result<Vec<u8>> {
        Ok(InviteKeys::derive(&invite_secret(link)?).open_card(sealed)?)
    }

    /// Opens an invite: checks the inviter's offer against the link's secret, pins the inviter's
    /// account key, and returns this person's reply (account key and MAC) for the inviter.
    pub fn accept_invite(&mut self, link: &str, offer: &[u8]) -> Result<Vec<u8>> {
        tx(&self.provider, |p| {
            let me = identity(p)?;
            let keys = InviteKeys::derive(&invite_secret(link)?);
            let (inviter_id, inviter_key, mac) = parse_pairing_message(offer)?;
            keys.check_account_key_mac(Role::Inviter, &inviter_id, &inviter_key, &mac)?;
            let own = key32(&me.account_key)?;
            let mut sm = space_meta(p)?;
            sm.partner = Some(Partner { account_id: inviter_id, account_key: Bytes(inviter_key.to_vec()) });
            sm.accounts = Some((Bytes(inviter_key.to_vec()), Bytes(own.to_vec())));
            save(p, "space", &sm)?;
            let reply_mac = keys.account_key_mac(Role::Joiner, &me.account_id, &own)?;
            pairing_message(&me.account_id, &own, &reply_mac)
        })
    }

    /// The inviter checks the joiner's reply, pins the joiner's key, and founds the space's group:
    /// it claims a key package for each of the two accounts' other devices and commits.
    pub fn finish_pairing(&mut self, reply: &[u8]) -> Result<()> {
        tx(&self.provider, |p| {
            let me = identity(p)?;
            let invite: PairingSecret = load(p, "invite")?.ok_or(CoreError::NotReady("no invite"))?;
            let secret: [u8; 16] = invite.secret.array().ok_or_else(|| CoreError::Format("invite".into()))?;
            let keys = InviteKeys::derive(&secret);
            let (joiner_id, joiner_key, mac) = parse_pairing_message(reply)?;
            keys.check_account_key_mac(Role::Joiner, &joiner_id, &joiner_key, &mac)?;
            let mut sm = space_meta(p)?;
            sm.partner = Some(Partner { account_id: joiner_id, account_key: Bytes(joiner_key.to_vec()) });
            sm.accounts = Some((me.account_key.clone(), Bytes(joiner_key.to_vec())));
            save(p, "space", &sm)?;
            forget(p, "invite")?;
            queue(p, "GET", "/mls/space".into(), None, Purpose::Space { then: SpaceThen::Found })?;
            Ok(())
        })
    }

    // ---------- Devices ----------

    /// The old device shows a QR code (a one-time key, a link secret and the account key).
    pub fn link_offer(&mut self) -> Result<Vec<u8>> {
        tx(&self.provider, |p| {
            let me = identity(p)?;
            let (one_time, link_secret): ([u8; 32], [u8; 16]) = (random()?, random()?);
            save(p, "link_offer", &LinkOfferSecret { one_time: Bytes(one_time.to_vec()), link_secret: Bytes(link_secret.to_vec()) })?;
            Ok(LinkOffer::new(one_time, link_secret, key32(&me.account_key)?).qr())
        })
    }

    /// The id the server relays a link under (`/devices/link/:id`, 32 hex characters), from the QR
    /// code either device holds.
    pub fn link_offer_id(qr: &[u8]) -> Result<String> {
        Ok(hex(&LinkQr::parse(qr)?.offer_id()))
    }

    /// The new device scans the QR code and replies (its one-time key and a confirm tag).
    pub fn link_accept(&mut self, qr: &[u8]) -> Result<Vec<u8>> {
        let (reply, channel) = LinkQr::parse(qr)?.accept(random()?)?;
        self.mem.link_channel = Some(channel);
        Ok(reply)
    }

    /// The old device checks the reply and seals the account and backup keys to the new device.
    pub fn link_send_keys(&mut self, reply: &[u8]) -> Result<Vec<u8>> {
        let Engine { provider, mem } = self;
        let secrets = mem.secrets.as_ref().ok_or(CoreError::Locked)?;
        tx(provider, |p| {
            let me = identity(p)?;
            let offer: LinkOfferSecret = load(p, "link_offer")?.ok_or(CoreError::NotReady("no link offer"))?;
            let link = LinkOffer::new(key32(&offer.one_time)?, offer.link_secret.array().ok_or(CoreError::Format("link".into()))?, key32(&me.account_key)?);
            let keys = LinkedKeys { account_id: me.account_id.clone(), account_seed: secrets.account_seed.clone(), backup_key: secrets.backup_key.clone() };
            let sealed = link.seal_keys(reply, &keys)?;
            forget(p, "link_offer")?;
            Ok(sealed)
        })
    }

    /// The new device opens the keys (checked against the QR code's account key), takes the
    /// account, certifies itself and registers. The old device then adds it ([`Engine::add_device`]).
    pub fn link_finish(&mut self, sealed: &[u8], device_id: &str) -> Result<()> {
        let channel = self.mem.link_channel.take().ok_or(CoreError::NotReady("no link in progress"))?;
        let keys = channel.open_keys(sealed)?;
        let secrets = AccountSecrets { account_seed: keys.account_seed.clone(), backup_key: keys.backup_key.clone() };
        self.unlock(&keys.account_id, secrets)?;
        self.certify_device(device_id)
    }

    /// Adds one of this account's devices (after it registered): claims its key package, commits.
    pub fn add_device(&mut self, device_id: &str) -> Result<()> {
        tx(&self.provider, |p| {
            let claim = Claim { founding: false, restore: None, remaining: vec![device_id.into()], collected: Vec::new() };
            queue(p, "POST", "/mls/key-packages/claim".into(), Some(json!({ "deviceId": device_id })), Purpose::Claim { claim })?;
            Ok(())
        })
    }

    /// Removes a device of this account; this device itself signs out (a proposal another device
    /// commits, then the server revokes it).
    pub fn remove_device(&mut self, device_id: &str) -> Result<()> {
        tx(&self.provider, |p| {
            let (me, device) = device(p)?;
            if me.device_id.as_deref() == Some(device_id) {
                let mut sm = space_meta(p)?;
                if let Some(mut space) = load_space(p, &sm)? {
                    let proposal = space.leave(p, &device)?;
                    queue(p, "POST", "/mls/messages".into(), Some(json!({ "message": b64::encode(&proposal) })), Purpose::Plain)?;
                }
                queue(p, "DELETE", format!("/mls/devices/{device_id}"), None, Purpose::Plain)?;
                sm.removed = true;
                save(p, "space", &sm)?;
                return Ok(());
            }
            push_op(p, Op::Commit { op: CommitOp::Remove { device_ids: vec![device_id.into()] } }, false)?;
            pump(p)
        })
    }

    /// An Update of this device's leaf (every 7 days, after a removal).
    pub fn update_keys(&mut self) -> Result<()> {
        tx(&self.provider, |p| {
            push_op(p, Op::Commit { op: CommitOp::Update }, false)?;
            pump(p)
        })
    }

    /// No old device to hand: the recovery code opens the vault (fetched next), the device
    /// certifies itself under the account key, joins by external commit, and reads the history
    /// from the key backup.
    pub fn join_with_recovery(&mut self, account_id: &str, recovery_code: &str, device_id: &str) -> Result<()> {
        recovery::parse(recovery_code)?;
        self.mem.recovery = Some(Recovery { code: Zeroizing::new(recovery_code.into()), account_id: account_id.into(), device_id: device_id.into() });
        tx(&self.provider, |p| queue(p, "GET", "/mls/vault".into(), None, Purpose::Vault).map(|_| ()))
    }

    /// Starting over without the recovery key (ENCRYPTION.md §4, decision 3), on a fresh install:
    /// a new account key (from [`Engine::create_account_key`]), this device certified under it, and
    /// the account's key replaced on the server (its other devices are signed out, its old key
    /// backups and vault deleted). The partner checks the new safety code and their device
    /// restores the space; this device holds their Welcome until its person checks theirs.
    pub fn start_over(&mut self, account_id: &str, secrets: AccountSecrets, device_id: &str) -> Result<()> {
        let Engine { provider, mem } = self;
        tx(provider, |p| {
            if load::<Identity>(p, "identity")?.is_some() {
                return Err(CoreError::NotAllowed("start over on a fresh install"));
            }
            unlock(p, mem, account_id, secrets)?;
            let mut sm = space_meta(p)?;
            sm.restoring = true;
            sm.safety_changed = true;
            save(p, "space", &sm)?;
            note(p, false, "you started over: once your partner checks your new safety code, they can bring your space back".into())?;
            certify_as(p, mem, device_id, true)
        })
    }

    /// The partner started over and this person checked their new safety code: adds the
    /// partner's new device to the group (and removes the old ones), then sends it the space's item
    /// keys over MLS. Refused until the safety code was checked again.
    pub fn help_restore(&mut self) -> Result<()> {
        tx(&self.provider, |p| {
            let sm = space_meta(p)?;
            if sm.pending_partner_key.is_none() {
                return Err(CoreError::NotAllowed("your partner hasn't started over"));
            }
            if !sm.verified {
                return Err(CoreError::NotAllowed("check your partner's safety code first"));
            }
            if sm.removed || sm.closed || !load_space(p, &sm)?.is_some_and(|s| s.is_active()) {
                return Err(CoreError::NotReady("no space"));
            }
            if !queued(p, |x| matches!(x, Purpose::Space { then: SpaceThen::Restore }))? {
                queue(p, "GET", "/mls/space".into(), None, Purpose::Space { then: SpaceThen::Restore })?;
            }
            Ok(())
        })
    }

    // ---------- Traffic ----------

    /// Queues a sync: the inbox, item changes, key-package top-up, items whose time has come, and
    /// any key backups an extension left. Requests that failed are tried again.
    pub fn sync(&mut self) -> Result<()> {
        let Engine { provider, mem } = self;
        mem.parked.clear();
        tx(provider, |p| {
            let Some(me) = load::<Identity>(p, "identity")? else { return Ok(()) };
            if me.device_id.is_none() {
                return Ok(());
            }
            let mut sm = space_meta(p)?;
            if sm.removed {
                return Ok(());
            }
            // Away longer than the inbox keeps anything (phase 6a, §12.3): a commit or a key may be
            // gone, so this device rejoins once the inbox is read.
            if sm.inbox_read_at > 0 && now() - sm.inbox_read_at > INBOX_DAYS * 86_400 && sm.group_id.is_some() && !sm.closed && !sm.heal_due {
                sm.heal_due = true;
                save(p, "space", &sm)?;
            }
            // A rejoin an extension made: its key backup, now that the app has the backup key.
            if sm.heal_backups && mem.secrets.is_some() {
                sm.heal_backups = false;
                save(p, "space", &sm)?;
                if !queued(p, |x| matches!(x, Purpose::Backups))? {
                    queue(p, "GET", "/items/backups".into(), None, Purpose::Backups)?;
                }
            }
            // In a space: one request for all of it (crate::fast).
            let together = sm.group_id.is_some() && sm.space_id.is_some();
            if together && !queued(p, |x| matches!(x, Purpose::Sync))? {
                queue(p, "POST", "/mls/sync".into(), None, Purpose::Sync)?;
            }
            // The one look for keys that never came (request 565): the backups first, then every
            // change. Not while a join or a restore is still under way.
            let settled = sm.group_id.is_some() && !sm.closed && !sm.restoring && sm.restored_by.is_none() && !sm.healing && !sm.heal_due;
            if settled && !sm.looked && mem.secrets.is_some() && !queued(p, |x| matches!(x, Purpose::Backups | Purpose::Look { .. } | Purpose::Commit { .. }))? {
                queue(p, "GET", "/items/backups".into(), None, Purpose::Backups)?;
            }
            if sm.group_id.is_some() {
                if !together && !queued(p, |x| matches!(x, Purpose::Changes))? {
                    queue(p, "GET", format!("/items/changes?since={}", sm.items_cursor), None, Purpose::Changes)?;
                }
                let t = now();
                for r in records_of(p, &[WAITING])? {
                    let id = r.id;
                    if r.state == ItemState::Waiting && r.key.is_some() && r.visible_at.is_none_or(|at| at <= t) {
                        queue_fetch(p, &id)?;
                    }
                }
            }
            if !together {
                if !queued(p, |x| matches!(x, Purpose::Inbox))? {
                    queue(p, "GET", "/mls/inbox".into(), None, Purpose::Inbox)?;
                }
                if !queued(p, |x| matches!(x, Purpose::KeyPackageCount))? {
                    queue(p, "GET", "/mls/key-packages/count".into(), None, Purpose::KeyPackageCount)?;
                }
                // The space's account keys: a partner who started over shows here first.
                if (sm.group_id.is_some() || sm.restoring) && !sm.closed && !queued(p, |x| matches!(x, Purpose::Space { .. }))? {
                    queue(p, "GET", "/mls/space".into(), None, Purpose::Space { then: SpaceThen::Refresh })?;
                }
            }
            flush_backlog(p, mem)?;
            pump(p)
        })
    }

    /// The requests to run now, in order. Each is leased to this process for a minute.
    pub fn next_requests(&mut self) -> Result<Vec<HttpRequest>> {
        self.lease(true)
    }

    /// `chores`: acks and key backups too, as requests of their own when no catch-up takes them.
    fn lease(&mut self, chores: bool) -> Result<Vec<HttpRequest>> {
        let Engine { provider, mem } = self;
        tx(provider, |p| {
            pump(p)?;
            if chores {
                fast::queue_acks(p)?;
            }
            let mut outbox: Outbox = load_or(p, "outbox")?;
            let t = now();
            let mut changed = prune_fetches(p, &mut outbox, t)?;
            let mut out = Vec::new();
            // Sends keep their order: one at a time, and none past one that waits (crate::fast).
            let mut held = false;
            for id in outbox.entries.iter().map(|e| e.id).collect::<Vec<_>>() {
                let Some(i) = outbox.entries.iter().position(|e| e.id == id) else { continue };
                let e = &outbox.entries[i];
                // What follows a start over's new account key needs it: it waits until that's done.
                let gate = matches!(e.purpose, Purpose::AccountKey { start_over: true });
                let send = fast::is_send(&e.purpose);
                if e.lease_until > t || mem.parked.contains(&e.id) {
                    held |= send;
                    if gate {
                        break;
                    }
                    continue;
                }
                if (send && held) || (!chores && matches!(e.purpose, Purpose::BackupMany { .. })) {
                    continue;
                }
                match fast::ready(p, mem, &mut outbox, i)? {
                    fast::Ready::Go => {}
                    fast::Ready::Wait => {
                        held |= send;
                        continue;
                    }
                    fast::Ready::Drop => {
                        outbox.entries.retain(|e| e.id != id);
                        changed = true;
                        continue;
                    }
                }
                held |= send;
                let Some(e) = outbox.entries.iter_mut().find(|e| e.id == id) else { continue };
                e.lease_until = t + LEASE_SECS;
                out.push(HttpRequest { id: e.id, method: e.method.clone(), path: e.path.clone(), body: e.body.clone() });
                if gate {
                    break;
                }
            }
            if !out.is_empty() || changed {
                save(p, "outbox", &outbox)?;
            }
            Ok(out)
        })
    }

    /// A request's answer. `status` 0 means it never reached the server; it, a 5xx, a 429 or a
    /// 401 leaves the request for the next sync.
    pub fn handle_response(&mut self, id: u64, status: u16, body: &[u8]) -> Result<()> {
        let Engine { provider, mem } = self;
        tx(provider, |p| {
            let mut outbox: Outbox = load_or(p, "outbox")?;
            let Some(at) = outbox.entries.iter().position(|e| e.id == id) else { return Err(CoreError::NotFound) };
            if status == 0 || status >= 500 || status == 429 || status == 401 {
                // A start over the server refused for being late: it waits for a fresh sign-in.
                if status == 401
                    && matches!(outbox.entries[at].purpose, Purpose::AccountKey { start_over: true })
                    && json_body(body).get("error").and_then(Value::as_str) == Some("reauth_required")
                {
                    save(p, "start_over_reauth", &true)?;
                }
                outbox.entries[at].lease_until = 0;
                mem.parked.insert(id);
                return save(p, "outbox", &outbox);
            }
            let entry = outbox.entries.remove(at);
            save(p, "outbox", &outbox)?;
            dispatch(p, mem, entry, status, body)?;
            pump(p)
        })
    }

    /// How the partner's item reads as a notification, for the app's own island while it's open
    /// (request 498): the same words, from the same lines, as its push would show. `None` for this
    /// person's own item, one that isn't open here, and a kind that asks for no push.
    pub fn words(&mut self, id: &str) -> Result<Option<PushResult>> {
        tx(&mut self.provider, |p| {
            let Some(r) = item(p, id)? else { return Ok(None) };
            let body = r.body.as_deref().map(|b| json_body(b.as_bytes())).unwrap_or(Value::Null);
            if r.mine || r.state != ItemState::Open || !items::asks_for_push(r.kind.as_deref(), &body) {
                return Ok(None);
            }
            let prefs: Prefs = load_or(p, "prefs")?;
            let presentation = worded(p, &r, &body, &prefs)?;
            Ok(Some(PushResult { item_id: Some(r.id.clone()), kind: r.kind.clone(), opened: true, locked: prefs.locked_notifications, presentation, ..PushResult::default() }))
        })
    }

    /// A content push (ENCRYPTION.md §6; the layout is Appendix B, "Pushes"), in the notification
    /// service extension: processes the MLS messages it carries (skipping any the inbox already
    /// brought), opens the item from the sealed copy it carries when it can, and says how the
    /// notification reads. When the item isn't open yet and a fetch could open it, it queues that
    /// fetch and sets `needs_fetch`: the host runs [`Engine::push_requests`] and calls this again
    /// with the same payload. Each call saves what it showed ([`Notified`]). Nothing here waits on
    /// the network, and the store's lock is held only for the call.
    pub fn handle_push(&mut self, payload: &[u8]) -> Result<PushResult> {
        let Engine { provider, mem } = self;
        tx(provider, |p| {
            let outer = json_body(payload);
            let value = outer.get("ilov3u").cloned().unwrap_or(outer);
            let prefs: Prefs = load_or(p, "prefs")?;
            let mut result = PushResult { presentation: Presentation::fallback(), locked: prefs.locked_notifications, ..PushResult::default() };
            let mut sm = space_meta(p)?;
            // A push for another space (one this device left) changes nothing here.
            let space = str_field(&value, "space");
            if space.is_some() && sm.space_id.is_some() && space != sm.space_id {
                return Ok(result);
            }
            for m in value.get("messages").and_then(Value::as_array).cloned().unwrap_or_default() {
                let seq = m.get("seq").and_then(Value::as_u64).unwrap_or(0);
                if seq <= sm.last_seq {
                    continue;
                }
                let kind = str_field(&m, "kind").unwrap_or_default();
                if let Ok(body) = b64_field(&m, "body") {
                    process_entry(p, mem, &mut sm, &kind, &body)?;
                    result.processed += 1;
                }
                sm = SpaceMeta { last_seq: seq, ..space_meta(p)? };
                save(p, "space", &sm)?;
                if sm.removed {
                    break;
                }
            }
            let Some(id) = str_field(&value, "item").or_else(|| str_field(&value, "itemId")) else { return Ok(result) };
            result.item_id = Some(id.clone());
            let mut record = item(p, &id)?;
            // The small sealed item, when the push carried it and the key is here.
            if let (Some(r), Some(sealed)) = (record.as_mut(), value.get("sealed")) {
                let version = value.get("version").and_then(Value::as_u64).map_or(r.version, |v| v as u32);
                if r.state == ItemState::Waiting && r.key.is_some() && version == r.version {
                    if let (Ok(ct), Ok(cm)) = (b64_field(sealed, "ciphertext"), b64_field(sealed, "commitment")) {
                        match open_record(&sm, r, &ct, &cm) {
                            Ok(()) => put_item(p, r)?,
                            Err(e) => note(p, true, format!("an item didn't open: {e}"))?,
                        }
                    }
                }
            }
            // 2l: the writer's own held item went out (a scheduled note, a dated letter's day): the
            // server tells the writer's devices with `delivered`, and the words say it arrived.
            let delivered = value.get("delivered") == Some(&Value::Bool(true));
            match &record {
                Some(r) if delivered && r.mine && r.state == ItemState::Open => {
                    result.opened = true;
                    result.kind = r.kind.clone();
                    result.presentation = notify::present_delivered(r.kind.as_deref(), &r.id, prefs.partner_name.as_deref().unwrap_or(""), prefs.locked_notifications);
                }
                // A delivery for anything else (not this writer's, not here): the neutral words.
                Some(_) | None if delivered => {}
                Some(r) if r.state == ItemState::Open => {
                    let body = r.body.as_deref().map(|b| json_body(b.as_bytes())).unwrap_or(Value::Null);
                    result.opened = true;
                    result.kind = r.kind.clone();
                    // A spoiler's words, and those of a photo sent to be seen once, stay inside.
                    let hidden = r.view_once || body.get("spoiler") == Some(&Value::Bool(true)) || body.get("spoilerCaption") == Some(&Value::Bool(true));
                    if !prefs.locked_notifications && !hidden {
                        result.text = str_field(&body, "text");
                    }
                    result.presentation = worded(p, r, &body, &prefs)?;
                    if r.kind.as_deref() == Some(items::CHAT) && !prefs.locked_notifications && !hidden {
                        result.subtitle = reply_quote(p, &body)?;
                    }
                }
                Some(r) if r.state == ItemState::Waiting => {
                    result.held = r.visible_at.is_some_and(|at| at > now());
                    if !result.held && r.key.is_some() {
                        if !queued(p, |x| matches!(x, Purpose::Fetch { id: f } if *f == id))? {
                            queue(p, "GET", format!("/items/{id}"), None, Purpose::Fetch { id: id.clone() })?;
                        }
                        result.needs_fetch = true;
                    }
                }
                Some(_) => {}
                // The key hasn't arrived: it waits in the inbox.
                None => {
                    if !sm.removed && !sm.closed {
                        if !queued(p, |x| matches!(x, Purpose::Inbox))? {
                            queue(p, "GET", "/mls/inbox".into(), None, Purpose::Inbox)?;
                        }
                        result.needs_fetch = true;
                    }
                }
            }
            let mut notified: Notified = load_or(p, "notified")?;
            notified.items.retain(|n| n.item_id != id);
            notified.items.push(NotifiedItem {
                item_id: id,
                kind: result.kind.clone(),
                title: result.presentation.title.clone(),
                body: result.presentation.body.clone(),
                opened: result.opened,
                at: now(),
            });
            let excess = notified.items.len().saturating_sub(NOTIFIED_MAX);
            notified.items.drain(..excess);
            save(p, "notified", &notified)?;
            Ok(result)
        })
    }

    /// The requests a notification extension makes for a push: the inbox fetch, its
    /// acknowledgement, and the fetch of the pushed item (`item_id`), leased like
    /// [`Engine::next_requests`]. Nothing else: the rest waits for the app.
    pub fn push_requests(&mut self, item_id: Option<&str>) -> Result<Vec<HttpRequest>> {
        let Engine { provider, mem } = self;
        tx(provider, |p| {
            let mut outbox: Outbox = load_or(p, "outbox")?;
            let t = now();
            let mut out = Vec::new();
            for e in outbox.entries.iter_mut() {
                if e.lease_until > t || mem.parked.contains(&e.id) {
                    continue;
                }
                let wanted = match &e.purpose {
                    Purpose::Inbox => true,
                    Purpose::Fetch { id } => Some(id.as_str()) == item_id,
                    Purpose::Plain => e.method == "POST" && e.path == "/mls/inbox/ack",
                    _ => false,
                };
                if !wanted {
                    continue;
                }
                e.lease_until = t + LEASE_SECS;
                out.push(HttpRequest { id: e.id, method: e.method.clone(), path: e.path.clone(), body: e.body.clone() });
            }
            if !out.is_empty() {
                save(p, "outbox", &outbox)?;
            }
            Ok(out)
        })
    }

    /// A widget's send (ENCRYPTION.md §6), in the widget's own process: only the requests that
    /// carry `item_id` (storing it, then its key message, which asks for the partner's push), so
    /// nothing else in the outbox goes out with the widget's narrower key; the app sends the rest.
    /// For a jar note drawn in a notification, `item_id` is the note and its request is the
    /// server's record of the first draw.
    pub fn send_requests(&mut self, item_id: &str) -> Result<Vec<HttpRequest>> {
        let Engine { provider, mem } = self;
        tx(provider, |p| {
            pump(p)?;
            let mut outbox: Outbox = load_or(p, "outbox")?;
            let t = now();
            let item_path = format!("/items/{item_id}");
            let jar_pull_path = format!("/jars/pulls/{item_id}");
            let mut out = Vec::new();
            // The one request a new item is now (crate::fast), completed just before it goes.
            for i in 0..outbox.entries.len() {
                let e = &outbox.entries[i];
                let its = matches!(&e.purpose, Purpose::Send { id, .. } if id == item_id) && e.lease_until <= t && !mem.parked.contains(&e.id);
                if its && fast::ready(p, mem, &mut outbox, i)? == fast::Ready::Go {
                    let e = &mut outbox.entries[i];
                    e.lease_until = t + LEASE_SECS;
                    out.push(HttpRequest { id: e.id, method: e.method.clone(), path: e.path.clone(), body: e.body.clone() });
                }
            }
            for e in outbox.entries.iter_mut() {
                if e.lease_until > t || mem.parked.contains(&e.id) {
                    continue;
                }
                let wanted = match &e.purpose {
                    Purpose::PutItem { id, .. } => id == item_id,
                    // Its key message, whether or not it asks for a push.
                    Purpose::KeyMessage { item } => item == item_id,
                    // A jar note's first draw (the notification's "Pull one"): the server's record
                    // of it, which stops the evening reminder.
                    Purpose::Plain => e.method == "POST" && e.path == jar_pull_path,
                    _ => false,
                };
                if !wanted || (e.method == "PUT" && e.path != item_path) {
                    continue;
                }
                e.lease_until = t + LEASE_SECS;
                out.push(HttpRequest { id: e.id, method: e.method.clone(), path: e.path.clone(), body: e.body.clone() });
            }
            if !out.is_empty() {
                save(p, "outbox", &outbox)?;
            }
            Ok(out)
        })
    }

    /// What the notification extension showed lately, newest last.
    pub fn notified(&self) -> Result<Vec<NotifiedItem>> {
        tx(&self.provider, |p| Ok(load_or::<Notified>(p, "notified")?.items))
    }

    /// The partner's name, as the app shows it (from their card): the notifications' `{from}`.
    pub fn set_partner_name(&mut self, name: &str) -> Result<()> {
        tx(&self.provider, |p| {
            let mut prefs: Prefs = load_or(p, "prefs")?;
            let name: String = name.trim().chars().take(60).collect();
            prefs.partner_name = (!name.is_empty()).then_some(name);
            save(p, "prefs", &prefs)
        })
    }

    /// Locked notifications (ENCRYPTION.md decision 5): every notification and widget reads neutral.
    pub fn set_locked_notifications(&mut self, locked: bool) -> Result<()> {
        tx(&self.provider, |p| {
            let mut prefs: Prefs = load_or(p, "prefs")?;
            prefs.locked_notifications = locked;
            save(p, "prefs", &prefs)
        })
    }

    /// The settings the extensions read.
    pub fn prefs(&self) -> Result<Prefs> {
        tx(&self.provider, |p| load_or(p, "prefs"))
    }

    // ---------- Items ----------

    /// Sends an item: a fresh key, sealed, stored on the server, then its key to every device in
    /// the space. `visible_at` (Unix seconds) holds it back from the partner until then.
    pub fn send(&mut self, kind: &str, json_body: &str, media: Option<&str>, visible_at: Option<i64>, view_once: bool) -> Result<String> {
        let body: Value = serde_json::from_str(json_body)?;
        let media: Option<Value> = media.map(serde_json::from_str).transpose()?;
        check_body(kind, &body)?;
        if view_once && !(kind == items::CHAT && body.get("type").and_then(Value::as_str) == Some("image")) && kind != items::MEDIA {
            return Err(CoreError::Format("only photos and videos are sent to be seen once".into()));
        }
        tx(&self.provider, |p| send_item(p, kind, &body, &media, visible_at, view_once))
    }

    // ---------- Distance and stats (phase 5c) ----------

    /// Shares this device's location (`{ "lat", "lon" }` from iOS's reduced-accuracy fix): rounded,
    /// sealed under a fresh key as `loc-<device>`, put at the server's one row for this device
    /// (replacing the last), and its key sent to the space. Never backed up; gone after 24 hours.
    pub fn share_location(&mut self, json_body: &str) -> Result<()> {
        let raw: Value = serde_json::from_str(json_body)?;
        tx(&self.provider, |p| {
            let me = identity(p)?;
            let sm = space_meta(p)?;
            if sm.group_id.is_none() || sm.removed {
                return Err(CoreError::NotReady("not in a space"));
            }
            if location::turned_on(p, &me.account_id)? != Some(true) {
                return Err(CoreError::NotAllowed("distance is off"));
            }
            // Only once both have turned it on (decision M6): nothing for a partner who hasn't.
            if !location::partner_on(p, &me.account_id)? {
                return Err(CoreError::NotAllowed("their distance is off"));
            }
            let device = me.device_id.clone().ok_or(CoreError::NotReady("this device isn't certified"))?;
            let t = now();
            let body = location::clean_body(&raw, t)?;
            let mut l = location::load(p)?;
            let v = l.entries.iter().find(|e| e.device == device).map_or(1, |e| e.v + 1);
            let id = location::item_id(&device);
            let (key, sealed) = seal_new_version(&sm, &me, &id, v, items::LOCATION, &body, &None, t)?;
            let h = Bytes(sha256(&sealed.ciphertext).to_vec());
            l.entries.retain(|e| e.device != device);
            l.entries.push(location::LocEntry {
                device,
                account: me.account_id.clone(),
                mine: true,
                v,
                k: Bytes(key.to_vec()),
                h: h.clone(),
                at: t,
                body: Some(body.to_string()),
            });
            location::save(p, &l)?;
            let put = json!({
                "ciphertext": b64::encode(&sealed.ciphertext),
                "commitment": b64::encode(&sealed.commitment),
                "paddedSize": sealed.ciphertext.len().saturating_sub(16),
            });
            queue(p, "PUT", "/items/locations".into(), Some(put), Purpose::Plain)?;
            push_op(p, Op::Notice { message: AppMessage::Location { v, k: Bytes(key.to_vec()), h, at: t } }, false)
        })
    }

    /// Fetches the partner's newest locations (when the app opens, with distance on).
    pub fn refresh_locations(&mut self) -> Result<()> {
        tx(&self.provider, |p| {
            if !queued(p, |x| matches!(x, Purpose::Locations))? {
                queue(p, "GET", "/items/locations".into(), None, Purpose::Locations)?;
            }
            Ok(())
        })
    }

    /// Distance turned off: this person's locations go here and on the server (every one of their
    /// devices' rows); the partner's phone drops them when it sees the `distance` item or the rows
    /// gone. The app sends the `distance` item `{ on: false }` first.
    pub fn forget_locations(&mut self) -> Result<()> {
        tx(&self.provider, |p| {
            let me = identity(p)?;
            let mut l = location::load(p)?;
            l.entries.retain(|e| e.account != me.account_id);
            location::save(p, &l)?;
            queue(p, "DELETE", "/items/locations".into(), None, Purpose::Plain)?;
            Ok(())
        })
    }

    /// lists/100 A2: the items gone since the app last asked, with their files (see [`GoneItem`]);
    /// taking them empties the list.
    pub fn take_gone(&mut self) -> Result<Vec<GoneItem>> {
        tx(&self.provider, |p| {
            let gone: Gone = load_or(p, "gone")?;
            if !gone.items.is_empty() {
                save(p, "gone", &Gone::default())?;
            }
            Ok(gone.items)
        })
    }

    /// `{ mine, theirs, km, mineAt, theirsAt }` (crate::location::distance): km once both have
    /// distance on and each has a location from the last 24 hours.
    pub fn distance(&self) -> Result<String> {
        tx(&self.provider, |p| Ok(location::distance(p, &identity(p)?.account_id)?.to_string()))
    }

    /// The stats page and widget (crate::stats): `today` is the phone's day (YYYY-MM-DD) and
    /// `offset_minutes` its offset from UTC.
    pub fn stats(&self, today: &str, offset_minutes: i32) -> Result<String> {
        tx(&self.provider, |p| Ok(stats::stats(p, &identity(p)?.account_id, today, offset_minutes)?.to_string()))
    }

    /// The tests' clock: moves this thread's time by `secs` (`test-hooks`, never in the app).
    #[cfg(feature = "test-hooks")]
    #[doc(hidden)]
    pub fn test_shift_clock(secs: i64) {
        CLOCK_SHIFT.with(|c| c.set(c.get() + secs));
        // The MLS layer's clock too: leaf times and the away rule (phase 6c).
        ilov3u_mls::clock::shift(secs);
    }

    /// Leaves the store as a core from before request 565 did: it never looked for missing keys.
    #[cfg(feature = "test-hooks")]
    #[doc(hidden)]
    pub fn test_never_looked(&mut self) -> Result<()> {
        tx(&mut self.provider, |p| {
            let mut sm = space_meta(p)?;
            sm.looked = false;
            save(p, "space", &sm)
        })
    }

    /// Hides the partner's item on this device ("hide for me", phase 5a): its key and plaintext go
    /// here, and its children with it; later versions stay away. The author's copy is untouched.
    pub fn hide(&mut self, id: &str) -> Result<()> {
        tx(&self.provider, |p| {
            let me = identity(p)?;
            let mut r = item(p, id)?.ok_or(CoreError::NotFound)?;
            if r.mine || r.author_account == me.account_id {
                return Err(CoreError::NotAllowed("your own items are deleted for both, not hidden"));
            }
            tombstone(p, &mut r, ItemState::Hidden)?;
            items::drop_children(p, &me, id)?;
            pump(p)
        })
    }

    /// This person has read the chat through `through` (an item id): their read receipt moves there
    /// (one `read` item per person, edited forward; never back). Returns the receipt's id when it
    /// moved now.
    pub fn mark_read(&mut self, through: &str) -> Result<Option<String>> {
        tx(&self.provider, |p| {
            let me = identity(p)?;
            if space_meta(p)?.sends_held {
                return Ok(None);
            }
            let target = item(p, through)?.ok_or(CoreError::NotFound)?;
            let body = json!({ "through": through, "at": now() * 1000 });
            match items::read_mark(p, &me)? {
                Some(mark) if items::read_place(p, &mark)? >= target.place => Ok(None),
                Some(mark) => {
                    edit_item(p, &mark.id, &body, None)?;
                    Ok(Some(mark.id))
                }
                None => Ok(Some(send_item(p, items::READ, &body, &None, None, false)?)),
            }
        })
    }

    /// The chat's unread count (phase 5a): the partner's messages and signals not read yet (at
    /// most 99).
    pub fn unread(&self) -> Result<u32> {
        tx(&self.provider, |p| items::unread(p, &identity(p)?))
    }

    /// The icon's badge (phase 5a, from what this phone has opened): the chat's unread count, the
    /// partner's notes and letters not opened yet, and the jar's new notes on `day` (the owner's
    /// `YYYY-MM-DD`); at most 99.
    pub fn badge(&self, day: &str) -> Result<u32> {
        tx(&self.provider, |p| items::badge(p, &identity(p)?, day))
    }

    /// Keeps an item in "our memories" (`keep`), or lets this person's memory of it go: a child
    /// item, so it goes with its parent. A view-once item is never kept. Returns the memory's id.
    pub fn remember(&mut self, parent: &str, keep: bool) -> Result<Option<String>> {
        tx(&self.provider, |p| {
            let me = identity(p)?;
            let r = items::check_parent(p, parent)?;
            if r.view_once {
                return Err(CoreError::NotAllowed("a photo sent to be seen once is never kept"));
            }
            match (items::own_child(p, &me, parent, items::MEMORY)?, keep) {
                (Some(m), true) => Ok(Some(m.id)),
                (Some(m), false) => {
                    delete_item(p, &m.id)?;
                    Ok(None)
                }
                (None, true) => Ok(Some(send_item(p, items::MEMORY, &json!({ "parent": parent }), &None, None, false)?)),
                (None, false) => Ok(None),
            }
        })
    }

    /// A heart or one emoji on an item (`None` takes it back): one reaction per person per item,
    /// its own small item pointing at the parent ([`items`]). Returns the reaction's id.
    pub fn react(&mut self, parent: &str, reaction: Option<&str>) -> Result<Option<String>> {
        if let Some(r) = reaction {
            items::check_reaction(r)?;
        }
        tx(&self.provider, |p| {
            let me = identity(p)?;
            items::check_parent(p, parent)?;
            let existing = items::own_child(p, &me, parent, items::REACTION)?;
            match (existing, reaction) {
                (Some(r), None) => {
                    delete_item(p, &r.id)?;
                    Ok(None)
                }
                (Some(r), Some(value)) => {
                    edit_item(p, &r.id, &json!({ "parent": parent, "reaction": value.trim() }), None)?;
                    Ok(Some(r.id))
                }
                (None, Some(value)) => Ok(Some(send_item(p, items::REACTION, &json!({ "parent": parent, "reaction": value.trim() }), &None, None, false)?)),
                (None, None) => Ok(None),
            }
        })
    }

    /// Marks the partner's item opened (read), once: an `opened` item pointing at it. Returns the
    /// mark's id when one was sent now.
    pub fn mark_opened(&mut self, parent: &str) -> Result<Option<String>> {
        tx(&self.provider, |p| {
            let me = identity(p)?;
            let r = items::check_parent(p, parent)?;
            if r.mine || items::own_child(p, &me, parent, items::OPENED)?.is_some() {
                return Ok(None);
            }
            // A letter's opened mark says so, and asks for a push: its writer hears it was opened (2l).
            let body = if r.kind.as_deref() == Some(items::LETTER) { json!({ "parent": parent, "of": items::LETTER }) } else { json!({ "parent": parent }) };
            Ok(Some(send_item(p, items::OPENED, &body, &None, None, false)?))
        })
    }

    /// Asks for an item that's waiting (its key here, its ciphertext not): the content extension
    /// opening a long letter. True when its fetch is queued; the host then runs
    /// [`Engine::push_requests`] with the id.
    pub fn fetch_item(&mut self, id: &str) -> Result<bool> {
        tx(&self.provider, |p| {
            let Some(r) = item(p, id)? else { return Ok(false) };
            if r.state != ItemState::Waiting || r.key.is_none() || r.visible_at.is_some_and(|at| at > now()) {
                return Ok(false);
            }
            if !queued(p, |x| matches!(x, Purpose::Fetch { id: f } if f == id))? {
                queue(p, "GET", format!("/items/{id}"), None, Purpose::Fetch { id: id.into() })?;
            }
            Ok(true)
        })
    }

    // ---------- The jar ([`items`]) ----------

    /// What the next pull would bring (`{ noteId, fresh, revisited }`), or None for an empty jar.
    /// `feeling` and `energy`: the owner's check-in today (energy 0-4, 2 when unknown).
    pub fn jar_peek(&self, feeling: Option<&str>, energy: u8) -> Result<Option<String>> {
        tx(&self.provider, |p| Ok(items::peek(p, &identity(p)?, feeling, energy)?.map(|v| v.to_string())))
    }

    /// The jar at a glance on `day` (the owner's `YYYY-MM-DD`): `{ total, fresh, pulled, daily, last }`.
    pub fn jar_summary(&self, day: &str) -> Result<String> {
        tx(&self.provider, |p| Ok(items::summary(p, &identity(p)?, day)?.to_string()))
    }

    /// Pulls a note from this person's jar (JSON [`JarPull`], plus `openedId` when its first
    /// draw sent an opened mark now), or None when the jar is empty.
    pub fn jar_pull(&mut self, request_id: &str, day: &str, feeling: Option<&str>, energy: u8, prefer: Option<&str>) -> Result<Option<String>> {
        tx(&self.provider, |p| {
            let me = identity(p)?;
            let sends_held = space_meta(p)?.sends_held;
            let pulled = items::pull(p, &me, request_id, day, feeling, energy, prefer, |note| {
                // The writer hears it was read; a held send (QC F6) leaves only the local draw.
                if sends_held || items::own_child(p, &me, note, items::OPENED)?.is_some() {
                    return Ok(None);
                }
                send_item(p, items::OPENED, &json!({ "parent": note }), &None, None, false).map(Some)
            })?;
            Ok(pulled.map(|(pull, opened)| {
                let mut v = serde_json::to_value(&pull).unwrap_or(Value::Null);
                if let (Value::Object(map), Some(id)) = (&mut v, opened) {
                    map.insert("openedId".into(), json!(id));
                }
                v.to_string()
            }))
        })
    }

    /// The pulls, newest first (24 a page, `before` an ordinal; `saved_only`: the kept ones):
    /// `{ items, next }`.
    pub fn jar_history(&self, before: Option<u32>, saved_only: bool) -> Result<String> {
        tx(&self.provider, |p| Ok(items::history(p, &identity(p)?, before, saved_only)?.to_string()))
    }

    /// Keeps a pull (or lets it go); the pull as JSON, or None when it's gone.
    pub fn jar_keep(&mut self, pull_id: &str, saved: bool) -> Result<Option<String>> {
        tx(&self.provider, |p| Ok(items::keep(p, pull_id, saved)?.map(|x| serde_json::to_value(&x).unwrap_or(Value::Null).to_string())))
    }

    /// One item as the app shows it.
    pub fn open_item(&self, id: &str) -> Result<Option<OpenedItem>> {
        tx(&self.provider, |p| Ok(item(p, id)?.as_ref().map(opened)))
    }

    /// What a report needs for each of `ids` (the reporter's own opened copies): the key and the
    /// sealed content, rebuilt from the opened item the way `seal_new_version` builds it. Never
    /// shown to the page: the app seals it to the moderation key at once (CorePlugin).
    pub fn report_items(&self, ids: &[String]) -> Result<Vec<ReportItem>> {
        tx(&self.provider, |p| {
            let mut out = Vec::with_capacity(ids.len());
            for id in ids {
                let r = item(p, id)?.ok_or(CoreError::NotFound)?;
                // While a new version waits, its key is here and the words are still the old ones.
                let (Some(key), Some(body), ItemState::Open) = (r.key.as_ref(), r.body.as_deref(), r.state) else {
                    return Err(CoreError::NotReady("that item isn't open on this device"));
                };
                let body: Value = serde_json::from_str(body)?;
                let media: Option<Value> = r.media.as_deref().map(serde_json::from_str).transpose()?;
                // As `seal_new_version` builds it: the sealed `at` too, for a version that has one.
                let mut sealed = json!({ "kind": r.kind, "body": body, "media": media });
                if let (Some(at), Value::Object(map)) = (r.sealed_at, &mut sealed) {
                    map.insert("at".into(), json!(at));
                }
                let plaintext = serde_json::to_vec(&sealed)?;
                out.push(ReportItem {
                    id: r.id.clone(),
                    version: r.version,
                    key: key.0.clone(),
                    author_account: r.author_account.clone(),
                    author_device: r.author_device.clone(),
                    plaintext,
                });
            }
            Ok(out)
        })
    }

    /// How many times this device has rejoined its space as itself, and whether a rejoin is due or
    /// under way (phase 6a, ENCRYPTION.md §12.3). For the tests and diagnostics; nothing shows it.
    pub fn heal_state(&self) -> Result<(u32, bool)> {
        tx(&self.provider, |p| {
            let sm = space_meta(p)?;
            Ok((sm.heals, sm.heal_due || sm.healing))
        })
    }

    /// Every item this device knows, in the order it learned them.
    pub fn items(&self) -> Result<Vec<OpenedItem>> {
        self.items_where(&ItemFilter::default())
    }

    /// The items a screen shows (phase 4c): by kind (from the per-kind index), changed since a
    /// time, the last `limit` learned; in the order this device learned them.
    pub fn items_where(&self, filter: &ItemFilter) -> Result<Vec<OpenedItem>> {
        tx(&self.provider, |p| items_in(p, filter))
    }

    /// Edits one of this person's items: a new version with a new key. `visible_at`: None keeps
    /// the item's release time; a time moves it (one now or past releases it at once).
    pub fn edit(&mut self, id: &str, json_body: &str, visible_at: Option<i64>) -> Result<()> {
        let body: Value = serde_json::from_str(json_body)?;
        tx(&self.provider, |p| {
            if let Some(r) = item(p, id)? {
                check_body(r.kind.as_deref().unwrap_or(""), &body)?;
            }
            edit_item(p, id, &body, visible_at)
        })
    }

    /// Deletes one of this person's items, for both (decision 7): the server drops it (and its
    /// backups), every device drops the plaintext and key, and its children go with it.
    pub fn delete(&mut self, id: &str) -> Result<()> {
        tx(&self.provider, |p| {
            delete_item(p, id)?;
            pump(p)
        })
    }

    /// The recipient viewed a view-once item: its key and plaintext go here, the blob on the server.
    pub fn mark_viewed(&mut self, id: &str) -> Result<()> {
        tx(&self.provider, |p| {
            let mut r = item(p, id)?.ok_or(CoreError::NotFound)?;
            if !r.view_once || r.mine {
                return Err(CoreError::NotAllowed("only a view-once item sent to this person"));
            }
            tombstone(p, &mut r, ItemState::Viewed)?;
            queue(p, "POST", format!("/items/{id}/viewed"), None, Purpose::Plain)?;
            Ok(())
        })
    }

    // ---------- Media ----------

    /// Seals a file (its own random key, 64 KiB STREAM chunks) from `input` to `output`; the
    /// reference goes into the item. Streams with constant memory (one chunk at a time, whatever
    /// the file's size). On any failure the partial output is removed.
    pub fn seal_file(input: &Path, output: &Path) -> Result<MediaRef> {
        let key = Zeroizing::new(random::<32>()?);
        let result = seal_stream(&key, input, output);
        if result.is_err() {
            let _ = std::fs::remove_file(output);
        }
        let (hash, size, sealed_size) = result?;
        Ok(MediaRef { key: Bytes(key.to_vec()), hash: Bytes(hash.to_vec()), size, sealed_size })
    }

    /// Opens a sealed file to `output`, streaming with constant memory. The blob must be the
    /// reference's size and hash: a blob that fails any check leaves no output behind.
    pub fn open_file(media_ref: &MediaRef, input: &Path, output: &Path) -> Result<()> {
        let result = open_stream(media_ref, input, output);
        if result.is_err() {
            let _ = std::fs::remove_file(output);
        }
        result
    }

    // ---------- Trust ----------

    /// The safety code: 60 digits in 12 groups of 5, the same on both phones.
    pub fn safety_code(&self) -> Result<String> {
        tx(&self.provider, |p| {
            let me = identity(p)?;
            let partner = partner_to_check(p, &space_meta(p)?, &me)?.filter(|x| !x.account_id.is_empty()).ok_or(CoreError::NotReady("no partner"))?;
            let code = safety::safety_code(&me.account_id, &key32(&me.account_key)?, &partner.account_id, &key32(&partner.account_key)?);
            Ok(safety::format_code(&code))
        })
    }

    /// The QR code this phone shows: its own key and the partner key it holds.
    pub fn safety_qr(&self) -> Result<Vec<u8>> {
        tx(&self.provider, |p| {
            let me = identity(p)?;
            let partner = partner_to_check(p, &space_meta(p)?, &me)?.ok_or(CoreError::NotReady("no partner"))?;
            Ok(safety::qr_payload(&key32(&me.account_key)?, &key32(&partner.account_key)?))
        })
    }

    /// Checks the partner's QR code; on a match the partner is marked verified, and told.
    pub fn verify_scan(&mut self, qr: &[u8]) -> Result<ScanOutcome> {
        let Engine { provider, mem } = self;
        tx(provider, |p| {
            let me = identity(p)?;
            let mut sm = space_meta(p)?;
            let partner = partner_to_check(p, &sm, &me)?.ok_or(CoreError::NotReady("no partner"))?;
            match safety::verify_scan(qr, &key32(&me.account_key)?, &key32(&partner.account_key)?)? {
                safety::ScanResult::Match => {
                    sm.verified = true;
                    sm.sends_held = false;
                    save(p, "space", &sm)?;
                    if sm.restoring {
                        // The Welcome (if it came) opens now; the partner hears once this device is in.
                        release_held(p, mem, &mut sm)?;
                    } else {
                        // A changed key checked: the banner gives way to "Help restore", and the
                        // partner hears once their new device is in (finish_restore).
                        sm.safety_changed = false;
                        save(p, "space", &sm)?;
                        if sm.pending_partner_key.is_none() {
                            push_op(p, Op::Notice { message: AppMessage::Verified }, false)?;
                        }
                    }
                    pump(p)?;
                    Ok(ScanOutcome::Match)
                }
                safety::ScanResult::Mismatch { their_key, my_key } => Ok(ScanOutcome::Mismatch { their_key, my_key }),
            }
        })
    }

    /// The space's devices, from the group's certificates.
    pub fn devices(&self) -> Result<Vec<DeviceInfo>> {
        tx(&self.provider, |p| {
            let me = identity(p)?;
            let Some(space) = load_space(p, &space_meta(p)?)? else { return Ok(Vec::new()) };
            Ok(space
                .members()
                .into_iter()
                .map(|m| DeviceInfo {
                    mine: m.account_key.as_slice() == me.account_key.0.as_slice(),
                    this_device: Some(&m.device_id) == me.device_id.as_ref() && m.account_id == me.account_id,
                    device_id: m.device_id,
                    account_id: m.account_id,
                })
                .collect())
        })
    }

    // ---------- Space ----------

    /// Leaves the space, for both people (ENCRYPTION.md §8, "leave" or "leave and block"): the
    /// final "closed" message to every device, `POST /space/leave`, then this device's group state
    /// goes. What it has opened stays, read-only. The device stays signed in.
    pub fn close(&mut self, block: bool) -> Result<()> {
        tx(&self.provider, |p| {
            let mut sm = space_meta(p)?;
            if let (Ok((_, device)), Some(mut space)) = (self::device(p), load_space(p, &sm)?) {
                let closed = Zeroizing::new(serde_json::to_vec(&AppMessage::Closed)?);
                if let Ok(sealed) = space.send(p, &device, &closed) {
                    queue(p, "POST", "/mls/messages".into(), Some(json!({ "message": b64::encode(&sealed) })), Purpose::Plain)?;
                }
            }
            queue(p, "POST", "/space/leave".into(), Some(json!({ "block": block })), Purpose::Plain)?;
            close_here(p, &mut sm)
        })
    }

    /// The partner accepted a reopen and this device founds the new group (the other devices join
    /// by its Welcome). Both account keys stay the ones pinned at pairing.
    pub fn reopen(&mut self) -> Result<()> {
        tx(&self.provider, |p| {
            let mut sm = space_meta(p)?;
            if !sm.closed {
                return Err(CoreError::NotReady("the space isn't closed"));
            }
            sm.closed = false;
            sm.removed = false;
            save(p, "space", &sm)?;
            queue(p, "GET", "/mls/space".into(), None, Purpose::Space { then: SpaceThen::Found })?;
            Ok(())
        })
    }

    /// Signs this device out: it leaves the group (a proposal another device commits), the server
    /// forgets it, and the space's state and items here are wiped.
    pub fn sign_out(&mut self) -> Result<()> {
        tx(&self.provider, |p| {
            let me = identity(p)?;
            let sm = space_meta(p)?;
            if let (Ok((_, device)), Some(mut space)) = (self::device(p), load_space(p, &sm)?) {
                if let Ok(proposal) = space.leave(p, &device) {
                    queue(p, "POST", "/mls/messages".into(), Some(json!({ "message": b64::encode(&proposal) })), Purpose::Plain)?;
                }
            }
            if let Some(id) = &me.device_id {
                queue(p, "DELETE", format!("/mls/devices/{id}"), None, Purpose::Plain)?;
            }
            p.store().clear(Table::Items)?;
            p.store().clear(Table::Mls)?;
            forget_index(p)?;
            for name in ["space", "ops", "backlog", "invite", "link_offer", "jar"] {
                forget(p, name)?;
            }
            let mut me = me;
            me.device_id = None;
            me.certificate = None;
            save(p, "identity", &me)?;
            save(p, "space", &SpaceMeta { removed: true, ..SpaceMeta::default() })
        })
    }

    // ---------- Widgets ----------

    /// A small JSON snapshot for the widgets (read in the widget's own process, from the store,
    /// with nothing decrypted again): the latest signal from each person, the newest note each way,
    /// the space's named signals (the Signals widget's catalogue past the seven defaults, phase 5a),
    /// the badge's count, whether the safety code is checked, and the partner's name. With locked
    /// notifications on it stays neutral: no words, no signal, no names, `locked: true`. It reads
    /// only the kinds it shows (phase 5a), however long the chat.
    pub fn widget_snapshot(&self) -> Result<String> {
        tx(&self.provider, |p| {
            let sm = space_meta(p)?;
            let prefs: Prefs = load_or(p, "prefs")?;
            let (mut latest_mine, mut latest_partner): (Option<ItemRecord>, Option<ItemRecord>) = (None, None);
            newest_first(p, &[items::SIGNAL], None, |_, id| {
                let Some(r) = item(p, id)? else { return Ok(true) };
                if r.state == ItemState::Open {
                    let slot = if r.mine { &mut latest_mine } else { &mut latest_partner };
                    if slot.is_none() {
                        *slot = Some(r);
                    }
                }
                Ok(latest_mine.is_none() || latest_partner.is_none())
            })?;
            let locked = prefs.locked_notifications;
            let brief = |r: &Option<ItemRecord>| {
                r.as_ref().map(|r| {
                    let body = r.body.as_deref().map(|b| json_body(b.as_bytes())).unwrap_or(Value::Null);
                    if locked {
                        return json!({ "id": r.id, "at": r.updated_at });
                    }
                    json!({ "id": r.id, "kind": r.kind, "text": str_field(&body, "text"), "signal": str_field(&body, "signal"), "name": str_field(&body, "name"), "emoji": str_field(&body, "emoji"), "at": r.updated_at })
                })
            };
            let me = identity(p).ok();
            Ok(json!({
                "v": 3,
                "joined": sm.group_id.is_some() && !sm.removed && !sm.closed,
                "fromPartner": brief(&latest_partner),
                "fromMe": brief(&latest_mine),
                "verified": sm.verified,
                "partnerName": if locked { None } else { prefs.partner_name.clone() },
                "locked": locked,
                // The Notes widget: the newest note or letter each way, with the other's marks.
                "latestNote": items::latest_note(p, false, locked)?,
                "sentNote": items::latest_note(p, true, locked)?,
                // The Con widget (phase 4b): the space's "together since" and "next meeting";
                // nothing while notifications are locked (the widget shows a neutral face).
                "together": if locked { None } else { items::space_value(p, items::TOGETHER)? },
                "meeting": if locked { None } else { items::space_value(p, items::MEETING)? },
                // The Signals widget's catalogue (phase 5a): the seven defaults are the widget's
                // own; these are the space's named ones. Their buttons stay while locked, unnamed.
                "signals": items::signal_catalogue(p)?.into_iter().map(|s| if locked { json!({ "id": s["id"], "sound": s["sound"] }) } else { s }).collect::<Vec<_>>(),
                // The badge (phase 5a): counted here, from what this phone has opened.
                "unread": match &me { Some(me) => items::unread(p, me)?, None => 0 },
            })
            .to_string())
        })
    }
}

#[cfg(test)]
mod index_tests {
    use super::*;
    use std::time::Instant;

    fn record(id: &str, kind: Option<&str>, updated_at: i64) -> ItemRecord {
        ItemRecord {
            id: id.into(),
            version: 1,
            key: None,
            ct_hash: None,
            author_account: "a".into(),
            author_device: "d".into(),
            kind: kind.map(str::to_owned),
            body: kind.map(|_| r#"{"text":"a few words of a message, as long as a chat line can be"}"#.to_owned()),
            media: None,
            visible_at: None,
            view_once: false,
            teaser: None,
            state: if kind.is_some() { ItemState::Open } else { ItemState::Waiting },
            mine: false,
            created_at: updated_at,
            sealed_at: None,
            updated_at,
            place: None,
        }
    }

    fn store() -> (std::path::PathBuf, Provider) {
        // A counter too: the tests run in parallel, and two can start in the same microsecond (the
        // clock's step here), which made them share, and then delete, one store.
        static NEXT: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
        let n = NEXT.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
        let nanos = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos();
        let dir = std::env::temp_dir().join(format!("ilov3u-index-{}-{nanos}-{n}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let p = Provider::open(&dir, &[7u8; 32]).unwrap();
        (dir, p)
    }

    fn ids(items: &[OpenedItem]) -> Vec<String> {
        items.iter().map(|i| i.id.clone()).collect()
    }

    fn kinds(list: &[&str]) -> Vec<String> {
        list.iter().map(|k| k.to_string()).collect()
    }

    /// 5,000 items the way phase 5 has them (mostly chat messages, all at the same second): a
    /// screen asking for its kinds reads only those, a limit reads only the last ones, and the
    /// place pages them back to the first without a gap or a repeat. Timings with --nocapture.
    #[test]
    fn items_where_reads_only_the_kinds_asked_for_and_pages_by_place() {
        let (dir, p) = store();
        let mix = ["chat", "chat", "chat", "chat", "chat", "chat", "chat", "chat", "note", "letter", "reaction", "together", "profile"];
        let filled = Instant::now();
        tx(&p, |p| {
            for n in 0..5_000 {
                // Every one at the same second: times never order them.
                put_item(p, &record(&format!("item-{n:05}"), Some(mix[n % mix.len()]), 1_000))?;
            }
            // Two waiting ones whose kinds aren't known yet.
            put_item(p, &ItemRecord { key: Some(Bytes(vec![1; 32])), ..record("sealed-1", None, 9_000) })?;
            put_item(p, &ItemRecord { key: Some(Bytes(vec![1; 32])), ..record("sealed-2", None, 9_001) })
        })
        .unwrap();
        let filled = filled.elapsed();
        let time = |filter: &ItemFilter| {
            let started = Instant::now();
            let got = tx(&p, |p| items_in(p, filter)).unwrap();
            (got, started.elapsed())
        };
        let (all, t_all) = time(&ItemFilter::default());
        assert_eq!(all.len(), 5_002);
        assert_eq!(all.first().unwrap().id, "item-00000", "the order this device learned them");
        assert!(all.windows(2).all(|w| w[0].place + 1 == w[1].place), "places count up from 0");
        let mail = ItemFilter { kinds: kinds(&["note", "letter", "reaction", "opened"]), ..Default::default() };
        let (mailed, t_mail) = time(&mail);
        assert_eq!(mailed.len(), 1_152);
        let learned: Vec<String> = all.iter().filter(|i| matches!(i.kind.as_deref(), Some("note" | "letter" | "reaction"))).map(|i| i.id.clone()).collect();
        assert_eq!(ids(&mailed), learned, "several kinds come back in the order they were learned");
        let (wid, t_widgets) = time(&ItemFilter { kinds: kinds(&["together", "profile"]), ..Default::default() });
        assert_eq!(wid.len(), 768);
        let (last, t_last) = time(&ItemFilter { kinds: kinds(&["chat"]), limit: Some(50), ..Default::default() });
        assert_eq!(last.len(), 50);
        assert_eq!(last.last().unwrap().id, "item-04999", "the newest chat item");
        // Paging the chat back to its first message by place: 3,080 messages, every one once.
        let chat: Vec<String> = all.iter().filter(|i| i.kind.as_deref() == Some("chat")).map(|i| i.id.clone()).collect();
        let mut paged: Vec<String> = Vec::new();
        let mut before = None;
        let paging = Instant::now();
        loop {
            let (page, _) = time(&ItemFilter { kinds: kinds(&["chat"]), limit: Some(50), before, ..Default::default() });
            if page.is_empty() {
                break;
            }
            before = Some(page[0].place);
            paged.splice(0..0, ids(&page));
        }
        let paging = paging.elapsed();
        assert_eq!(paged, chat, "no gap and no repeat, whatever the times");
        let (recent, t_since) = time(&ItemFilter { since: Some(9_000), ..Default::default() });
        assert_eq!(ids(&recent), ["sealed-1", "sealed-2"]);
        let (waiting, _) = time(&ItemFilter { kinds: kinds(&[WAITING]), ..Default::default() });
        assert_eq!(ids(&waiting), ["sealed-1", "sealed-2"]);
        // A waiting one that opens joins its kind at its own place, and leaves the waiting list.
        tx(&p, |p| put_item(p, &record("sealed-1", Some("note"), 9_002))).unwrap();
        let (notes, _) = time(&ItemFilter { kinds: kinds(&["note"]), ..Default::default() });
        assert_eq!(notes.last().unwrap().id, "sealed-1");
        assert_eq!(notes.last().unwrap().place, 5_000);
        assert_eq!(ids(&time(&ItemFilter { kinds: kinds(&[WAITING]), ..Default::default() }).0), ["sealed-2"]);
        // A new version waiting keeps its kind, and its place.
        tx(&p, |p| put_item(p, &ItemRecord { key: Some(Bytes(vec![2; 32])), version: 2, ..record("item-04999", None, 9_003) })).unwrap();
        let (chat_now, _) = time(&ItemFilter { kinds: kinds(&["chat"]), limit: Some(1), ..Default::default() });
        assert_eq!((chat_now[0].id.as_str(), chat_now[0].place, chat_now[0].state.as_str()), ("item-04999", 4_999, "waiting"));
        // No row grows with the history: every page holds at most INDEX_PAGE ids.
        tx(&p, |p| {
            assert!(load::<Index>(p, "index")?.is_none(), "no single index row");
            let map: KindMap = load_or(p, "kinds")?;
            for (kind, pages) in &map.kinds {
                for n in pages {
                    assert!(load_or::<KindPage>(p, &kind_page_key(kind, *n))?.ids.len() as u64 <= INDEX_PAGE);
                }
            }
            for n in 0..20 {
                assert!(load_or::<Index>(p, &index_page_key(n))?.ids.len() as u64 <= INDEX_PAGE);
            }
            Ok(())
        })
        .unwrap();
        let one_more = Instant::now();
        tx(&p, |p| put_item(p, &record("item-new", Some("chat"), 9_004))).unwrap();
        let one_more = one_more.elapsed();
        eprintln!(
            "5,002 items (filled in {filled:?}): all {t_all:?}; mail kinds (1,152) {t_mail:?}; widgets kinds (768) {t_widgets:?}; last 50 chat {t_last:?}; all 3,080 chat in pages of 50 {paging:?}; since {t_since:?}; one more item {one_more:?}"
        );
        drop(p);
        let _ = std::fs::remove_dir_all(dir);
    }

    /// A store from before phase 5a (one `index` row, phase 4c's per-kind rows) moves to the pages
    /// once, keeping the order, and its records get their places.
    #[test]
    fn an_older_store_moves_to_the_pages_once() {
        let (dir, p) = store();
        tx(&p, |p| {
            let mut old = Index::default();
            for n in 0..600 {
                let id = format!("old-{n:04}");
                let kind = if n % 3 == 0 { "note" } else { "chat" };
                p.store().put_item(&id, &Zeroizing::new(serde_json::to_vec(&record(&id, Some(kind), 1_000))?))?;
                old.ids.push(id);
            }
            save(p, "index", &old)?;
            save(p, "index-kinds", &json!({ "kinds": ["note", "chat"], "built": true }))?;
            save(p, "index:note", &json!({ "ids": [] }))
        })
        .unwrap();
        let notes = tx(&p, |p| items_in(p, &ItemFilter { kinds: kinds(&["note"]), ..Default::default() })).unwrap();
        assert_eq!(notes.len(), 200);
        assert_eq!(notes[1].id, "old-0003");
        assert_eq!(notes[1].place, 3);
        tx(&p, |p| {
            assert!(load::<Index>(p, "index")?.is_none());
            assert!(load::<Value>(p, "index:note")?.is_none());
            assert_eq!(index_head(p)?.count, 600);
            assert_eq!(item(p, "old-0599")?.unwrap().place, Some(599));
            put_item(p, &record("new-one", Some("chat"), 2_000))?;
            assert_eq!(item(p, "new-one")?.unwrap().place, Some(600));
            Ok(())
        })
        .unwrap();
        drop(p);
        let _ = std::fs::remove_dir_all(dir);
    }
}

/// lists/100 A1 (gap 8): small items are all one size on the server.
#[cfg(test)]
mod floor_tests {
    use super::*;
    use crate::feelings::{COMFORTS, FEELINGS};
    use ilov3u_crypto::pad::padded_len;

    /// The size the server stores for a body of this kind (paddedSize: the padded plaintext).
    fn stored(kind: &str, body: &Value) -> usize {
        padded_len(item_plaintext(kind, body, &None, 1_765_000_000_000).unwrap().len())
    }

    /// Time zones of every length the phones send, the audit's included (zones are up to 32 long).
    const ZONES: &[&str] = &["UTC", "Asia/Tokyo", "Europe/Paris", "Asia/Dubai", "Africa/Nairobi", "Europe/Amsterdam", "America/Denver", "Pacific/Auckland", "America/Sao_Paulo", "Australia/Melbourne", "America/Argentina/Buenos_Aires", "America/Argentina/ComodRivadavia"];

    #[test]
    fn every_feeling_battery_and_zone_is_one_size() {
        let moods = ["rose", "iris", "night", "cloud"];
        let mut sizes = HashSet::new();
        let mut count = 0;
        for zone in ZONES {
            for mood in moods {
                for feeling in FEELINGS.iter().map(|f| Value::from(f.key)).chain([Value::Null]) {
                    for battery in (0..=8).map(Value::from).chain([Value::Null]) {
                        // The day's check-in (shared/checkin.js todayBody), the largest energy and setAt.
                        let body = json!({ "day": "2026-12-13", "zone": zone, "mood": mood, "energy": 4, "feeling": feeling, "battery": battery, "setAt": 1_765_000_000 });
                        items::check_mood(&body).unwrap();
                        sizes.insert(stored(items::MOOD, &body));
                        count += 1;
                    }
                }
            }
        }
        assert_eq!(count, ZONES.len() * 4 * 17 * 10);
        assert_eq!(sizes.into_iter().collect::<Vec<_>>(), vec![544], "every check-in is stored at 544 bytes");
    }

    #[test]
    fn every_feeling_note_signal_comfort_and_reaction_is_the_same_size() {
        let mut bodies: Vec<(&str, Value)> = Vec::new();
        for f in FEELINGS {
            bodies.push((items::FEELING_NOTE, json!({ "feeling": f.key, "battery": 8, "changed": "feeling", "setAt": 1_765_000_000 })));
        }
        for b in 0..=8 {
            bodies.push((items::FEELING_NOTE, json!({ "feeling": "missing_you", "battery": b, "changed": "battery", "setAt": 1_765_000_000 })));
        }
        // From a widget or a notification (Core.swift sendSignal), and from the chat (src/lib/chatItems.js
        // itemOfMessage: its clientId, and the item it answers).
        let id = "0b9c4f8e-1d8a-4c5e-9f1a-2b3c4d5e6f70";
        for s in crate::signals::SIGNALS {
            bodies.push((items::SIGNAL, json!({ "signal": s.key })));
            bodies.push((items::SIGNAL, json!({ "signal": s.key, "clientId": id })));
            for t in crate::signals::SIGNALS {
                bodies.push((items::SIGNAL, json!({ "signal": s.key, "answers": t.key })));
                bodies.push((items::SIGNAL, json!({ "signal": s.key, "answers": t.key, "answering": id, "clientId": id })));
            }
        }
        for c in COMFORTS {
            bodies.push((items::SIGNAL, json!({ "signal": "thinking", "comfort": c.key })));
        }
        // A heart or one emoji on an item (the reaction's parent is an item id).
        for reaction in ["heart", "🥹", "♥"] {
            bodies.push((items::REACTION, json!({ "parent": "0b9c4f8e-1d8a-4c5e-9f1a-2b3c4d5e6f70", "reaction": reaction })));
        }
        bodies.push((items::DISTANCE, json!({ "on": true, "setAt": 1_765_000_000_000_i64 })));
        bodies.push((items::DISTANCE, json!({ "on": false, "setAt": 1_765_000_000_000_i64 })));
        let sizes: HashSet<usize> = bodies.iter().map(|(kind, body)| stored(kind, body)).collect();
        assert_eq!(sizes.into_iter().collect::<Vec<_>>(), vec![544], "{} small items, one size", bodies.len());
    }

    #[test]
    fn a_location_is_one_size_anywhere() {
        let places = [(0.0, 0.0), (1.3, 103.8), (-33.87, 151.21), (40.71, -74.01), (34.05, -118.24), (-54.8019, -68.303), (89.9999, -179.9999), (51.5, -0.12)];
        let sizes: HashSet<usize> = places
            .iter()
            .map(|(lat, lon)| stored(items::LOCATION, &location::clean_body(&json!({ "lat": lat, "lon": lon }), 1_765_000_000_000).unwrap()))
            .collect();
        assert_eq!(sizes.into_iter().collect::<Vec<_>>(), vec![544]);
    }

    #[test]
    fn the_filler_reaches_the_floor_and_old_readers_ignore_it() {
        for len in 0..600 {
            let body = json!({ "text": "x".repeat(len) });
            let plain = item_plaintext(items::CHAT, &body, &None, 1_765_000_000_000).unwrap();
            let base = serde_json::to_vec(&json!({ "kind": items::CHAT, "body": body, "media": None::<Value>, "at": 1_765_000_000_000_i64 })).unwrap().len();
            if base >= PLAIN_FLOOR {
                assert_eq!(plain.len(), base, "a long item is left as it was");
            } else {
                assert!((PLAIN_FLOOR..=PLAIN_FLOOR + 8).contains(&plain.len()), "{base} -> {}", plain.len());
                assert_eq!(padded_len(plain.len()), 544);
            }
            // What open_record reads (the named fields) is what was sealed; `pad` is left alone.
            let value: Value = serde_json::from_slice(&plain).unwrap();
            assert_eq!(str_field(&value, "kind").as_deref(), Some(items::CHAT));
            assert_eq!(value.get("body"), Some(&body));
            assert!(value.get("media").is_some_and(Value::is_null));
            assert_eq!(value.get("at").and_then(Value::as_i64), Some(1_765_000_000_000));
        }
    }

    #[test]
    fn a_sealed_small_item_opens_through_the_crypto_with_its_fields() {
        let key = [7u8; 32];
        let ctx = ItemContext { space_id: "s".into(), item_id: "i".into(), version: 1, author_account: "a".into(), author_device: "d".into() };
        let body = json!({ "signal": "hug" });
        let plain = item_plaintext(items::SIGNAL, &body, &None, 5).unwrap();
        let sealed = seal_item(&key, &ctx, &plain).unwrap();
        assert_eq!(sealed.ciphertext.len(), 544 + 16, "the padded plaintext and the tag");
        let opened = open_item(&key, &ctx, &sealed.ciphertext, &sealed.commitment).unwrap();
        let value: Value = serde_json::from_slice(&opened).unwrap();
        assert_eq!(value.get("body"), Some(&body));
    }
}
