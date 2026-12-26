//! The Swift surface of ilov3u's core (ENCRYPTION.md §10): one object, [`Core`], over the engine
//! (`ilov3u-core`), with errors as one enum. Calls are synchronous; Swift runs them off the main
//! thread. The free functions are the parts that need no store: the safety and recovery codes,
//! new account keys, sealed files and opening a vault.
//!
//! What crosses to Swift: content, requests for the host to run, and the account's keys (only for
//! the app to keep in its own Keychain group). The app's JavaScript gets content only; the plugin
//! never passes a key on.

use std::path::Path;
use std::sync::{Arc, Mutex, MutexGuard};

use ilov3u_core::{AccountSecrets, Engine, MediaRef, ScanOutcome};
use ilov3u_crypto::{recovery, safety, CryptoError};
use zeroize::Zeroizing;

uniffi::setup_scaffolding!();

/// Everything that can go wrong, as one enum.
#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error, uniffi::Error)]
pub enum CoreError {
    /// Decryption failed: a wrong key, or changed bytes.
    #[error("decryption failed")]
    Decrypt,
    /// The key doesn't match the stored key commitment.
    #[error("key commitment mismatch")]
    Commitment,
    /// The padding isn't the one canonical form.
    #[error("bad padding")]
    Padding,
    /// Malformed input: a wrong length, a bad encoding, an unknown version.
    #[error("malformed input")]
    Format,
    /// A recovery code with a typo.
    #[error("checksum mismatch")]
    Checksum,
    /// A device certificate or signature doesn't verify.
    #[error("bad signature")]
    Signature,
    /// A pairing or link MAC doesn't verify: a swapped key, most likely.
    #[error("bad MAC")]
    Mac,
    /// Input too long to encode.
    #[error("input too long")]
    TooLong,
    /// No randomness available.
    #[error("no randomness available")]
    Random,
    /// Another process holds the store's lock past the wait.
    #[error("the store is busy")]
    Busy,
    /// The store key doesn't open this store.
    #[error("the store key does not open this store")]
    WrongKey,
    /// The account keys aren't loaded in this process.
    #[error("the account keys aren't loaded")]
    Locked,
    /// The store failed.
    #[error("store: {message}")]
    Store { message: String },
    /// A step that needs something first (an account, a device, a space).
    #[error("not ready: {message}")]
    NotReady { message: String },
    /// A security check refused something; the space shows a warning.
    #[error("refused: {message}")]
    Refused { message: String },
    /// A cryptographic check failed inside the engine.
    #[error("crypto: {message}")]
    Crypto { message: String },
    /// OpenMLS failed.
    #[error("mls: {message}")]
    Mls { message: String },
    /// No such item, device or request.
    #[error("not found")]
    NotFound,
    /// Not this person's to do.
    #[error("not allowed: {message}")]
    NotAllowed { message: String },
}

impl From<CryptoError> for CoreError {
    fn from(e: CryptoError) -> Self {
        match e {
            CryptoError::Decrypt => CoreError::Decrypt,
            CryptoError::Commitment => CoreError::Commitment,
            CryptoError::Padding => CoreError::Padding,
            CryptoError::Format => CoreError::Format,
            CryptoError::Checksum => CoreError::Checksum,
            CryptoError::Signature => CoreError::Signature,
            CryptoError::Mac => CoreError::Mac,
            CryptoError::TooLong => CoreError::TooLong,
        }
    }
}

impl From<ilov3u_core::CoreError> for CoreError {
    fn from(e: ilov3u_core::CoreError) -> Self {
        use ilov3u_core::CoreError as E;
        match e {
            E::Busy => CoreError::Busy,
            E::WrongKey => CoreError::WrongKey,
            E::Store(message) => CoreError::Store { message },
            E::Locked => CoreError::Locked,
            E::NotReady(m) => CoreError::NotReady { message: m.into() },
            E::Refused(message) => CoreError::Refused { message },
            E::Crypto(message) => CoreError::Crypto { message },
            E::Mls(message) => CoreError::Mls { message },
            E::NotFound => CoreError::NotFound,
            E::Format(_) => CoreError::Format,
            E::NotAllowed(m) => CoreError::NotAllowed { message: m.into() },
        }
    }
}

fn key32(bytes: &[u8]) -> Result<[u8; 32], CoreError> {
    bytes.try_into().map_err(|_| CoreError::Format)
}

/// The engine's version.
#[uniffi::export]
pub fn core_version() -> String {
    ilov3u_core::version().to_owned()
}

// ---------- Records ----------

/// A person's account key (the 32-byte seed) and backup key: for the app's own Keychain group
/// (this device only), never for its web view.
#[derive(Clone, uniffi::Record)]
pub struct AccountKeys {
    pub account_seed: Vec<u8>,
    pub backup_key: Vec<u8>,
}

impl core::fmt::Debug for AccountKeys {
    fn fmt(&self, f: &mut core::fmt::Formatter<'_>) -> core::fmt::Result {
        f.write_str("AccountKeys(..)")
    }
}

impl AccountKeys {
    fn from_secrets(s: &AccountSecrets) -> Self {
        AccountKeys { account_seed: s.account_seed.to_vec(), backup_key: s.backup_key.to_vec() }
    }

    fn secrets(&self) -> Result<AccountSecrets, CoreError> {
        Ok(AccountSecrets {
            account_seed: Zeroizing::new(key32(&self.account_seed)?),
            backup_key: Zeroizing::new(key32(&self.backup_key)?),
        })
    }
}

/// What the app shows about the engine.
/// What a live event did (ilov3u-core fast.rs): taken, waiting for the one before it, or a gap.
#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Record)]
pub struct CoreLive {
    pub applied: bool,
    pub waits: bool,
    pub gap: bool,
}

/// What changed in the store since the last look: `all`, or these items (`kinds`: "" for one not
/// opened yet).
#[derive(Debug, Clone, PartialEq, Eq, uniffi::Record)]
pub struct CoreChanged {
    pub all: bool,
    pub ids: Vec<String>,
    pub kinds: Vec<String>,
}

/// An item of this person's that hasn't reached the server; `failed`: it was tried and didn't go.
#[derive(Debug, Clone, PartialEq, Eq, uniffi::Record)]
pub struct CoreSending {
    pub id: String,
    pub failed: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, uniffi::Record)]
pub struct CoreStatus {
    pub account_id: Option<String>,
    pub device_id: Option<String>,
    pub space_id: Option<String>,
    pub joined: bool,
    pub removed: bool,
    pub closed: bool,
    pub epoch: Option<u64>,
    pub unlocked: bool,
    pub pending_requests: u32,
    pub verified: bool,
    pub verified_by_partner: bool,
    /// The safety code changed and hasn't been checked again (a banner).
    pub safety_changed: bool,
    /// The partner started over and their new code was checked: "Help restore".
    pub can_help_restore: bool,
    /// This device started over and waits for the partner's help.
    pub restoring: bool,
    /// Nothing new is sent until the partner's changed safety code is checked again.
    pub sends_held: bool,
    /// A late start over was refused: sign in again (fresh), then sync.
    pub start_over_reauth: bool,
    pub warnings: Vec<String>,
    pub notices: Vec<String>,
}

/// An HTTP request for the host: `path` is under the API root, `body` is JSON.
#[derive(Debug, Clone, PartialEq, Eq, uniffi::Record)]
pub struct CoreRequest {
    pub id: u64,
    pub method: String,
    pub path: String,
    pub body: Option<String>,
}

/// One reported item: its key and content, for the report the app seals to the moderation key at
/// once (never handed to the page).
#[derive(Debug, Clone, PartialEq, Eq, uniffi::Record)]
pub struct ReportItem {
    pub id: String,
    pub version: u32,
    pub key: Vec<u8>,
    pub author_account: String,
    pub author_device: String,
    pub plaintext: Vec<u8>,
}

impl From<ilov3u_core::ReportItem> for ReportItem {
    fn from(r: ilov3u_core::ReportItem) -> Self {
        ReportItem { id: r.id, version: r.version, key: r.key, author_account: r.author_account, author_device: r.author_device, plaintext: r.plaintext }
    }
}

/// lists/100 A2: an item that went, and the stored files it named (their opened copies go too).
#[derive(Debug, Clone, PartialEq, Eq, uniffi::Record)]
pub struct CoreGone {
    pub id: String,
    pub objects: Vec<String>,
}

/// An item as the app shows it.
#[derive(Debug, Clone, PartialEq, Eq, uniffi::Record)]
pub struct CoreItem {
    pub id: String,
    pub version: u32,
    pub kind: Option<String>,
    pub body: Option<String>,
    pub media: Option<String>,
    pub mine: bool,
    pub author_device: String,
    pub state: String,
    pub visible_at: Option<i64>,
    pub view_once: bool,
    /// While it waits: a dated letter's teaser, `{ "kind": "letter", "opensAt" }` (JSON).
    pub teaser: Option<String>,
    pub created_at: i64,
    pub updated_at: i64,
    /// Where this device learned it (phase 5a): the order to show, and `items_where`'s `before`.
    pub place: u64,
}

impl From<ilov3u_core::OpenedItem> for CoreItem {
    fn from(i: ilov3u_core::OpenedItem) -> Self {
        CoreItem {
            id: i.id,
            version: i.version,
            kind: i.kind,
            body: i.body,
            media: i.media,
            mine: i.mine,
            author_device: i.author_device,
            state: i.state,
            visible_at: i.visible_at,
            view_once: i.view_once,
            teaser: i.teaser,
            created_at: i.created_at,
            updated_at: i.updated_at,
            place: i.place,
        }
    }
}

/// One device in the space.
#[derive(Debug, Clone, PartialEq, Eq, uniffi::Record)]
pub struct CoreDevice {
    pub device_id: String,
    pub account_id: String,
    pub mine: bool,
    pub this_device: bool,
}

/// What the notification extension shows (`Core.handle_push`): the notification itself (title,
/// words, sound, category, thread, bundled picture), and whether a fetch could still open the item.
#[derive(Debug, Clone, PartialEq, Eq, uniffi::Record)]
pub struct PushOutcome {
    pub item_id: Option<String>,
    pub kind: Option<String>,
    pub text: Option<String>,
    pub opened: bool,
    pub processed: u32,
    pub title: Option<String>,
    pub body: String,
    pub sound: Option<String>,
    pub category: Option<String>,
    pub thread: Option<String>,
    pub picture: Option<String>,
    /// A reply's `replying to "…"` (NOTIFICATIONS.md section 2.1).
    pub subtitle: Option<String>,
    pub needs_fetch: bool,
    pub held: bool,
    pub locked: bool,
}

impl From<ilov3u_core::PushResult> for PushOutcome {
    fn from(r: ilov3u_core::PushResult) -> Self {
        let n = r.presentation;
        PushOutcome {
            item_id: r.item_id,
            kind: r.kind,
            text: r.text,
            opened: r.opened,
            processed: r.processed,
            title: n.title,
            body: n.body,
            sound: n.sound,
            category: n.category,
            thread: n.thread,
            picture: n.picture,
            subtitle: r.subtitle,
            needs_fetch: r.needs_fetch,
            held: r.held,
            locked: r.locked,
        }
    }
}

/// One notification the extension showed lately.
#[derive(Debug, Clone, PartialEq, Eq, uniffi::Record)]
pub struct CoreNotified {
    pub item_id: String,
    pub kind: Option<String>,
    pub title: Option<String>,
    pub body: String,
    pub opened: bool,
    pub at: i64,
}

/// An invite: the link (secret in the fragment) to send, and what the app uploads
/// (`POST /invites`): the invite id, the sealed card and the inviter's offer.
#[derive(Debug, Clone, PartialEq, Eq, uniffi::Record)]
pub struct CoreInvite {
    pub link: String,
    pub invite_id: String,
    pub card: Vec<u8>,
    pub offer: Vec<u8>,
}

/// A safety-code scan's outcome.
#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum SafetyScan {
    Match,
    Mismatch { their_key: bool, my_key: bool },
}

impl From<ScanOutcome> for SafetyScan {
    fn from(s: ScanOutcome) -> Self {
        match s {
            ScanOutcome::Match => SafetyScan::Match,
            ScanOutcome::Mismatch { their_key, my_key } => SafetyScan::Mismatch { their_key, my_key },
        }
    }
}

// ---------- The Core object ----------

/// The engine for one store (one device). Every method takes the store's cross-process lock for
/// the length of the call; none waits on the network.
#[derive(uniffi::Object)]
pub struct Core {
    engine: Mutex<Engine>,
}

impl Core {
    fn engine(&self) -> MutexGuard<'_, Engine> {
        self.engine.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
    }
}

#[uniffi::export]
impl Core {
    /// Opens (or creates) the store in `dir` with the 32-byte store key.
    #[uniffi::constructor]
    pub fn open(dir: String, store_key: Vec<u8>) -> Result<Arc<Self>, CoreError> {
        let key = Zeroizing::new(key32(&store_key)?);
        Ok(Arc::new(Core { engine: Mutex::new(Engine::open(Path::new(&dir), &key)?) }))
    }

    pub fn status(&self) -> Result<CoreStatus, CoreError> {
        let s = self.engine().status()?;
        Ok(CoreStatus {
            account_id: s.account_id,
            device_id: s.device_id,
            space_id: s.space_id,
            joined: s.joined,
            removed: s.removed,
            closed: s.closed,
            epoch: s.epoch,
            unlocked: s.unlocked,
            pending_requests: s.pending_requests,
            verified: s.verified,
            verified_by_partner: s.verified_by_partner,
            safety_changed: s.safety_changed,
            can_help_restore: s.can_help_restore,
            restoring: s.restoring,
            sends_held: s.sends_held,
            start_over_reauth: s.start_over_reauth,
            warnings: s.warnings,
            notices: s.notices,
        })
    }

    // Account

    /// Hands the engine the account's keys (read from the app's Keychain).
    pub fn unlock(&self, account_id: String, keys: AccountKeys) -> Result<(), CoreError> {
        Ok(self.engine().unlock(&account_id, keys.secrets()?)?)
    }

    /// The account's keys once this process has them (after a link or a recovery), to save.
    pub fn account_keys(&self) -> Option<AccountKeys> {
        self.engine().account_secrets().as_ref().map(AccountKeys::from_secrets)
    }

    pub fn certify_device(&self, device_id: String) -> Result<(), CoreError> {
        Ok(self.engine().certify_device(&device_id)?)
    }

    pub fn seal_vault(&self, recovery_code: String) -> Result<(), CoreError> {
        Ok(self.engine().seal_vault(&recovery_code)?)
    }

    // Pairing

    pub fn invite(&self, card: Vec<u8>) -> Result<CoreInvite, CoreError> {
        let i = self.engine().invite(&card)?;
        Ok(CoreInvite { link: i.link, invite_id: i.invite_id, card: i.card, offer: i.offer })
    }

    pub fn accept_invite(&self, link: String, offer: Vec<u8>) -> Result<Vec<u8>, CoreError> {
        Ok(self.engine().accept_invite(&link, &offer)?)
    }

    pub fn finish_pairing(&self, reply: Vec<u8>) -> Result<(), CoreError> {
        Ok(self.engine().finish_pairing(&reply)?)
    }

    // Devices

    pub fn link_offer(&self) -> Result<Vec<u8>, CoreError> {
        Ok(self.engine().link_offer()?)
    }

    pub fn link_accept(&self, qr: Vec<u8>) -> Result<Vec<u8>, CoreError> {
        Ok(self.engine().link_accept(&qr)?)
    }

    pub fn link_send_keys(&self, reply: Vec<u8>) -> Result<Vec<u8>, CoreError> {
        Ok(self.engine().link_send_keys(&reply)?)
    }

    pub fn link_finish(&self, sealed: Vec<u8>, device_id: String) -> Result<(), CoreError> {
        Ok(self.engine().link_finish(&sealed, &device_id)?)
    }

    pub fn add_device(&self, device_id: String) -> Result<(), CoreError> {
        Ok(self.engine().add_device(&device_id)?)
    }

    pub fn remove_device(&self, device_id: String) -> Result<(), CoreError> {
        Ok(self.engine().remove_device(&device_id)?)
    }

    pub fn update_keys(&self) -> Result<(), CoreError> {
        Ok(self.engine().update_keys()?)
    }

    pub fn join_with_recovery(&self, account_id: String, recovery_code: String, device_id: String) -> Result<(), CoreError> {
        Ok(self.engine().join_with_recovery(&account_id, &recovery_code, &device_id)?)
    }

    /// Starting over without the recovery key, on a fresh install, with keys from
    /// `create_account_key` (ENCRYPTION.md §4): the partner's device restores the space once the
    /// two have checked each other's safety codes again.
    pub fn start_over(&self, account_id: String, keys: AccountKeys, device_id: String) -> Result<(), CoreError> {
        Ok(self.engine().start_over(&account_id, keys.secrets()?, &device_id)?)
    }

    /// The partner started over and their new safety code was checked: restore their space.
    pub fn help_restore(&self) -> Result<(), CoreError> {
        Ok(self.engine().help_restore()?)
    }

    // Traffic

    pub fn sync(&self) -> Result<(), CoreError> {
        Ok(self.engine().sync()?)
    }

    pub fn next_requests(&self) -> Result<Vec<CoreRequest>, CoreError> {
        Ok(self
            .engine()
            .next_requests()?
            .into_iter()
            .map(|r| CoreRequest { id: r.id, method: r.method, path: r.path, body: r.body })
            .collect())
    }

    /// As `next_requests`, but acks and key backups stay for the next catch-up.
    pub fn next_requests_now(&self) -> Result<Vec<CoreRequest>, CoreError> {
        Ok(self
            .engine()
            .next_requests_now()?
            .into_iter()
            .map(|r| CoreRequest { id: r.id, method: r.method, path: r.path, body: r.body })
            .collect())
    }

    /// A live event's data (the channel's "sync"), as JSON. Never waits on the network.
    pub fn handle_live(&self, event: String) -> Result<CoreLive, CoreError> {
        let r = self.engine().handle_live(event.as_bytes())?;
        Ok(CoreLive { applied: r.applied, waits: r.waits, gap: r.gap })
    }

    /// Whether an event still waits for the one before it.
    pub fn live_waits(&self) -> bool {
        self.engine().live_waits()
    }

    /// What changed since the last call; the list starts over.
    pub fn take_changed(&self) -> Result<CoreChanged, CoreError> {
        let c = self.engine().take_changed()?;
        let mut kinds: Vec<String> = c.items.iter().map(|i| i.kind.clone().unwrap_or_default()).collect();
        kinds.sort();
        kinds.dedup();
        Ok(CoreChanged { all: c.all, ids: c.items.into_iter().map(|i| i.id).collect(), kinds })
    }

    /// This person's items still on their way, oldest first.
    pub fn sending(&self) -> Result<Vec<CoreSending>, CoreError> {
        Ok(self.engine().sending()?.into_iter().map(|s| CoreSending { id: s.id, failed: s.failed }).collect())
    }

    /// "Try again" for an item that didn't go; the host then runs the requests.
    pub fn send_again(&self, id: String) -> Result<(), CoreError> {
        Ok(self.engine().send_again(&id)?)
    }

    /// Whether acks or key backups wait for a quiet moment's catch-up.
    pub fn chores_wait(&self) -> Result<bool, CoreError> {
        Ok(self.engine().chores_wait()?)
    }

    /// Once, as the app starts: what a killed app was sending is free to go again.
    pub fn release_leases(&self) -> Result<(), CoreError> {
        Ok(self.engine().release_leases()?)
    }

    /// A request's answer; `status` 0 when it never reached the server.
    pub fn handle_response(&self, id: u64, status: u16, body: Vec<u8>) -> Result<(), CoreError> {
        Ok(self.engine().handle_response(id, status, &body)?)
    }

    /// How the partner's item reads as a notification, for the open app's island; `None` when it
    /// would have been none.
    pub fn words(&self, id: String) -> Result<Option<PushOutcome>, CoreError> {
        Ok(self.engine().words(&id)?.map(PushOutcome::from))
    }

    /// A content push, in the notification service extension (ENCRYPTION.md §6).
    pub fn handle_push(&self, payload: Vec<u8>) -> Result<PushOutcome, CoreError> {
        Ok(self.engine().handle_push(&payload)?.into())
    }

    /// The requests the extension makes for a push: the inbox, its ack, the pushed item.
    /// A widget's send: only the requests of `item_id` (its store, then its key message).
    pub fn send_requests(&self, item_id: String) -> Result<Vec<CoreRequest>, CoreError> {
        Ok(self
            .engine()
            .send_requests(&item_id)?
            .into_iter()
            .map(|r| CoreRequest { id: r.id, method: r.method, path: r.path, body: r.body })
            .collect())
    }

    pub fn push_requests(&self, item_id: Option<String>) -> Result<Vec<CoreRequest>, CoreError> {
        Ok(self
            .engine()
            .push_requests(item_id.as_deref())?
            .into_iter()
            .map(|r| CoreRequest { id: r.id, method: r.method, path: r.path, body: r.body })
            .collect())
    }

    /// What the extension showed lately, newest last.
    pub fn notified(&self) -> Result<Vec<CoreNotified>, CoreError> {
        Ok(self
            .engine()
            .notified()?
            .into_iter()
            .map(|n| CoreNotified { item_id: n.item_id, kind: n.kind, title: n.title, body: n.body, opened: n.opened, at: n.at })
            .collect())
    }

    /// The partner's name for notification titles.
    pub fn set_partner_name(&self, name: String) -> Result<(), CoreError> {
        Ok(self.engine().set_partner_name(&name)?)
    }

    /// Locked notifications on or off.
    pub fn set_locked_notifications(&self, locked: bool) -> Result<(), CoreError> {
        Ok(self.engine().set_locked_notifications(locked)?)
    }

    /// Whether locked notifications are on.
    pub fn locked_notifications(&self) -> Result<bool, CoreError> {
        Ok(self.engine().prefs()?.locked_notifications)
    }

    // Items

    pub fn send(&self, kind: String, json: String, media: Option<String>, visible_at: Option<i64>, view_once: bool) -> Result<String, CoreError> {
        Ok(self.engine().send(&kind, &json, media.as_deref(), visible_at, view_once)?)
    }

    pub fn open_item(&self, id: String) -> Result<Option<CoreItem>, CoreError> {
        Ok(self.engine().open_item(&id)?.map(CoreItem::from))
    }

    pub fn items(&self) -> Result<Vec<CoreItem>, CoreError> {
        Ok(self.engine().items()?.into_iter().map(CoreItem::from).collect())
    }

    /// The items a screen shows: only `kinds` (empty: all), changed at or after `since` (seconds),
    /// the last `limit` this device learned before the place `before` (the page before: its first
    /// item's `place`); in the order it learned them.
    pub fn items_where(&self, kinds: Vec<String>, since: Option<i64>, limit: Option<u32>, before: Option<u64>) -> Result<Vec<CoreItem>, CoreError> {
        let filter = ilov3u_core::ItemFilter { kinds, since, limit, before };
        Ok(self.engine().items_where(&filter)?.into_iter().map(CoreItem::from).collect())
    }

    /// Hides the partner's item on this device ("hide for me").
    pub fn hide(&self, id: String) -> Result<(), CoreError> {
        Ok(self.engine().hide(&id)?)
    }

    /// This person read the chat through `through`: their read receipt moves there (forward only);
    /// its id when it moved now.
    pub fn mark_read(&self, through: String) -> Result<Option<String>, CoreError> {
        Ok(self.engine().mark_read(&through)?)
    }

    /// Keeps an item in "our memories", or lets this person's memory of it go; the memory's id.
    pub fn remember(&self, parent: String, keep: bool) -> Result<Option<String>, CoreError> {
        Ok(self.engine().remember(&parent, keep)?)
    }

    /// The chat's unread count (at most 99).
    pub fn unread(&self) -> Result<u32, CoreError> {
        Ok(self.engine().unread()?)
    }

    /// The icon's badge: the chat's unread count, notes and letters not opened, and the jar's new
    /// notes on `day` (YYYY-MM-DD); at most 99.
    pub fn badge(&self, day: String) -> Result<u32, CoreError> {
        Ok(self.engine().badge(&day)?)
    }

    /// The keys and content of items being reported (ACCOUNTS.md section 6).
    pub fn report_items(&self, ids: Vec<String>) -> Result<Vec<ReportItem>, CoreError> {
        Ok(self.engine().report_items(&ids)?.into_iter().map(ReportItem::from).collect())
    }

    /// A new version; `visible_at` moves its release time (None keeps it; now or past: at once).
    pub fn edit(&self, id: String, json: String, visible_at: Option<i64>) -> Result<(), CoreError> {
        Ok(self.engine().edit(&id, &json, visible_at)?)
    }

    /// A heart or one emoji on an item (None takes it back); the reaction's id.
    pub fn react(&self, parent: String, reaction: Option<String>) -> Result<Option<String>, CoreError> {
        Ok(self.engine().react(&parent, reaction.as_deref())?)
    }

    /// Marks the partner's item opened, once; the mark's id when sent now.
    pub fn mark_opened(&self, parent: String) -> Result<Option<String>, CoreError> {
        Ok(self.engine().mark_opened(&parent)?)
    }

    /// Queues a waiting item's fetch (run it with `push_requests(item_id)`); false when there's
    /// nothing to fetch.
    pub fn fetch_item(&self, id: String) -> Result<bool, CoreError> {
        Ok(self.engine().fetch_item(&id)?)
    }

    // The jar (JSON in and out; ilov3u-core items.rs)

    /// `{ noteId, fresh, revisited }`, or None when the jar is empty.
    pub fn jar_peek(&self, feeling: Option<String>, energy: u8) -> Result<Option<String>, CoreError> {
        Ok(self.engine().jar_peek(feeling.as_deref(), energy)?)
    }

    /// `{ total, fresh, pulled, daily, last }` for the owner's `day` (YYYY-MM-DD).
    pub fn jar_summary(&self, day: String) -> Result<String, CoreError> {
        Ok(self.engine().jar_summary(&day)?)
    }

    /// A pull (`{ id, noteId, day, at, ordinal, saved, revisited, fresh, openedId? }`), or None.
    pub fn jar_pull(&self, request_id: String, day: String, feeling: Option<String>, energy: u8, prefer: Option<String>) -> Result<Option<String>, CoreError> {
        Ok(self.engine().jar_pull(&request_id, &day, feeling.as_deref(), energy, prefer.as_deref())?)
    }

    /// `{ items, next }`, newest first.
    pub fn jar_history(&self, before: Option<u32>, saved_only: bool) -> Result<String, CoreError> {
        Ok(self.engine().jar_history(before, saved_only)?)
    }

    pub fn jar_keep(&self, pull_id: String, saved: bool) -> Result<Option<String>, CoreError> {
        Ok(self.engine().jar_keep(&pull_id, saved)?)
    }

    pub fn delete(&self, id: String) -> Result<(), CoreError> {
        Ok(self.engine().delete(&id)?)
    }

    pub fn mark_viewed(&self, id: String) -> Result<(), CoreError> {
        Ok(self.engine().mark_viewed(&id)?)
    }

    // Trust

    pub fn safety_code(&self) -> Result<String, CoreError> {
        Ok(self.engine().safety_code()?)
    }

    pub fn safety_qr(&self) -> Result<Vec<u8>, CoreError> {
        Ok(self.engine().safety_qr()?)
    }

    pub fn verify_scan(&self, qr: Vec<u8>) -> Result<SafetyScan, CoreError> {
        Ok(self.engine().verify_scan(&qr)?.into())
    }

    pub fn devices(&self) -> Result<Vec<CoreDevice>, CoreError> {
        Ok(self
            .engine()
            .devices()?
            .into_iter()
            .map(|d| CoreDevice { device_id: d.device_id, account_id: d.account_id, mine: d.mine, this_device: d.this_device })
            .collect())
    }

    // Space

    /// Leaves the space for both (with `block`, the partner can't invite again).
    pub fn close(&self, block: bool) -> Result<(), CoreError> {
        Ok(self.engine().close(block)?)
    }

    /// Founds the new group after the partner accepted a reopen.
    pub fn reopen(&self) -> Result<(), CoreError> {
        Ok(self.engine().reopen()?)
    }

    /// Signs this device out of the space and wipes it.
    pub fn sign_out(&self) -> Result<(), CoreError> {
        Ok(self.engine().sign_out()?)
    }

    // Widgets

    pub fn widget_snapshot(&self) -> Result<String, CoreError> {
        Ok(self.engine().widget_snapshot()?)
    }

    // ---------- Distance and stats (phase 5c) ----------

    /// Shares this device's reduced-accuracy location (`{ "lat", "lon" }`): rounded, sealed, the
    /// server's one row for this device replaced, the key sent to the space. Needs distance on.
    pub fn share_location(&self, json_body: String) -> Result<(), CoreError> {
        Ok(self.engine().share_location(&json_body)?)
    }

    /// Fetches the partner's newest locations.
    pub fn refresh_locations(&self) -> Result<(), CoreError> {
        Ok(self.engine().refresh_locations()?)
    }

    /// Distance turned off: this person's locations go, here and on the server.
    pub fn forget_locations(&self) -> Result<(), CoreError> {
        Ok(self.engine().forget_locations()?)
    }

    /// lists/100 A2: the items gone since the last call (deleted, seen once, hidden) and their
    /// files, for the app to remove its opened copies and their delivered notifications.
    pub fn take_gone(&self) -> Result<Vec<CoreGone>, CoreError> {
        Ok(self.engine().take_gone()?.into_iter().map(|g| CoreGone { id: g.id, objects: g.objects }).collect())
    }

    /// `{ mine, theirs, km, mineAt, theirsAt }`: km once both have distance on.
    pub fn distance(&self) -> Result<String, CoreError> {
        Ok(self.engine().distance()?)
    }

    /// The stats (counts only) for a phone whose day is `today` at `offset_minutes` from UTC.
    pub fn stats(&self, today: String, offset_minutes: i32) -> Result<String, CoreError> {
        Ok(self.engine().stats(&today, offset_minutes)?)
    }
}

// ---------- Free functions ----------

/// What this core can do that an older one can't, by name (request 522): "pin-kinds".
#[uniffi::export]
pub fn core_knows() -> Vec<String> {
    ilov3u_core::KNOWS.iter().map(|k| (*k).to_owned()).collect()
}

/// A new account key and backup key (sign-up), for the app's Keychain and then `Core.unlock`.
#[uniffi::export]
pub fn create_account_keys() -> Result<AccountKeys, CoreError> {
    Ok(AccountKeys::from_secrets(&Engine::create_account_key()?))
}

/// Opens a vault the host fetched, with the recovery code (the recovery screens).
#[uniffi::export]
pub fn open_vault(account_id: String, recovery_code: String, sealed: Vec<u8>) -> Result<AccountKeys, CoreError> {
    Ok(AccountKeys::from_secrets(&Engine::open_vault(&account_id, &recovery_code, &sealed)?))
}

/// The invite id a link names (`GET /invites/:id`).
#[uniffi::export]
pub fn invite_id_of(link: String) -> Result<String, CoreError> {
    Ok(Engine::invite_id_of(&link)?)
}

/// Opens an inviter's sealed card with the link's secret.
#[uniffi::export]
pub fn open_invite_card(link: String, sealed: Vec<u8>) -> Result<Vec<u8>, CoreError> {
    Ok(Engine::open_invite_card(&link, &sealed)?)
}

/// The id a device link is relayed under (`/devices/link/:id`), from its QR code.
#[uniffi::export]
pub fn link_offer_id(qr: Vec<u8>) -> Result<String, CoreError> {
    Ok(Engine::link_offer_id(&qr)?)
}

/// Seals a file (its own key, 64 KiB chunks), streaming with constant memory; returns the
/// reference (JSON: `key`, `hash`, `size`, `sealed_size`) the item carries.
#[uniffi::export]
pub fn seal_file(input: String, output: String) -> Result<String, CoreError> {
    let r = Engine::seal_file(Path::new(&input), Path::new(&output))?;
    serde_json::to_string(&r).map_err(|_| CoreError::Format)
}

/// Opens a sealed file from its reference (JSON), streaming with constant memory and checking its
/// size, padding and hash; nothing is left at `output` when a check fails.
#[uniffi::export]
pub fn open_file(media_ref: String, input: String, output: String) -> Result<(), CoreError> {
    let r: MediaRef = serde_json::from_str(&media_ref).map_err(|_| CoreError::Format)?;
    Ok(Engine::open_file(&r, Path::new(&input), Path::new(&output))?)
}

/// The safety code from two accounts (the vectors' check; `Core.safetyCode` is the app's).
#[uniffi::export]
pub fn safety_code(
    my_account_id: String,
    my_account_key: Vec<u8>,
    partner_account_id: String,
    partner_account_key: Vec<u8>,
) -> Result<String, CoreError> {
    Ok(safety::safety_code(&my_account_id, &key32(&my_account_key)?, &partner_account_id, &key32(&partner_account_key)?))
}

/// The 60 digits in 12 groups of 5.
#[uniffi::export]
pub fn format_safety_code(code: String) -> String {
    safety::format_code(&code)
}

/// The QR payload one phone shows.
#[uniffi::export]
pub fn safety_qr_payload(own_account_key: Vec<u8>, partner_account_key: Vec<u8>) -> Result<Vec<u8>, CoreError> {
    Ok(safety::qr_payload(&key32(&own_account_key)?, &key32(&partner_account_key)?))
}

/// Checks a scanned QR payload against the keys this phone holds.
#[uniffi::export]
pub fn verify_safety_scan(payload: Vec<u8>, my_account_key: Vec<u8>, partner_account_key: Vec<u8>) -> Result<SafetyScan, CoreError> {
    Ok(match safety::verify_scan(&payload, &key32(&my_account_key)?, &key32(&partner_account_key)?)? {
        safety::ScanResult::Match => SafetyScan::Match,
        safety::ScanResult::Mismatch { their_key, my_key } => SafetyScan::Mismatch { their_key, my_key },
    })
}

/// A new recovery code (28 characters in 7 groups of 4).
#[uniffi::export]
pub fn new_recovery_code() -> Result<String, CoreError> {
    let mut secret = Zeroizing::new([0u8; 16]);
    getrandom::fill(secret.as_mut()).map_err(|_| CoreError::Random)?;
    Ok(recovery::encode(&secret))
}

/// Checks a typed recovery code: `Format` for the wrong length or a character that can't be in one,
/// `Checksum` for a typo.
#[uniffi::export]
pub fn check_recovery_code(code: String) -> Result<(), CoreError> {
    recovery::parse(&code)?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn vectors() -> serde_json::Value {
        let path = concat!(env!("CARGO_MANIFEST_DIR"), "/../../vectors/safety-code.json");
        serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap()
    }

    #[test]
    fn the_safety_code_matches_the_vectors_through_the_exported_functions() {
        let v = vectors();
        for c in v["cases"].as_array().unwrap() {
            let (a, b) = (&c["account_a"], &c["account_b"]);
            let key = |x: &serde_json::Value| hex::decode(x["key"].as_str().unwrap()).unwrap();
            let id = |x: &serde_json::Value| x["id"].as_str().unwrap().to_owned();
            let code = safety_code(id(a), key(a), id(b), key(b)).unwrap();
            assert_eq!(code, c["code"].as_str().unwrap());
            assert_eq!(format_safety_code(code), c["formatted"].as_str().unwrap());
            let qr = safety_qr_payload(key(b), key(a)).unwrap();
            assert_eq!(verify_safety_scan(qr, key(a), key(b)).unwrap(), SafetyScan::Match);
        }
    }

    #[test]
    fn keys_of_the_wrong_length_are_refused() {
        assert_eq!(safety_code("a".into(), vec![0; 31], "b".into(), vec![0; 32]), Err(CoreError::Format));
        assert_eq!(safety_qr_payload(vec![0; 32], vec![0; 33]), Err(CoreError::Format));
    }

    #[test]
    fn a_new_recovery_code_checks_out_and_a_typo_does_not() {
        let code = new_recovery_code().unwrap();
        assert_eq!(code.len(), 34);
        check_recovery_code(code.clone()).unwrap();
        assert_ne!(code, new_recovery_code().unwrap(), "fresh randomness each time");
        assert_eq!(check_recovery_code("0000".into()), Err(CoreError::Format));
    }

    #[test]
    fn the_core_object_opens_a_store_and_queues_a_device_s_registration() {
        let dir = std::env::temp_dir().join(format!("ilov3u-ffi-{}", ilov3u_core::uuid_v4().unwrap()));
        std::fs::create_dir_all(&dir).unwrap();
        let core = Core::open(dir.to_string_lossy().into(), vec![7; 32]).unwrap();
        assert!(matches!(Core::open(dir.to_string_lossy().into(), vec![7; 31]), Err(CoreError::Format)));
        assert_eq!(core.status().unwrap().account_id, None);
        let keys = create_account_keys().unwrap();
        assert!(matches!(core.certify_device("d1".into()), Err(CoreError::Locked)));
        core.unlock("account-a".into(), keys.clone()).unwrap();
        core.certify_device("d1".into()).unwrap();
        let requests = core.next_requests().unwrap();
        let paths: Vec<&str> = requests.iter().map(|r| r.path.as_str()).collect();
        assert_eq!(paths, ["/mls/account-key", "/mls/devices", "/mls/key-packages", "/mls/space"]);
        // No request carries a private key.
        let seed = ilov3u_core::b64::encode(&keys.account_seed);
        let backup = ilov3u_core::b64::encode(&keys.backup_key);
        assert!(requests.iter().all(|r| r.body.as_deref().is_none_or(|b| !b.contains(&seed) && !b.contains(&backup))));
        for r in &requests[..3] {
            core.handle_response(r.id, 200, b"{}".to_vec()).unwrap();
        }
        core.handle_response(requests[3].id, 200, br#"{"spaceId":"space-1","devices":[]}"#.to_vec()).unwrap();
        let status = core.status().unwrap();
        assert_eq!((status.device_id.as_deref(), status.space_id.as_deref(), status.pending_requests), (Some("d1"), Some("space-1"), 0));
        assert!(matches!(core.send("note".into(), "{}".into(), None, None, false), Err(CoreError::NotReady { .. })));
        // The same store opens again under its key, and not under another.
        drop(core);
        assert!(matches!(Core::open(dir.to_string_lossy().into(), vec![8; 32]), Err(CoreError::WrongKey)));
        let again = Core::open(dir.to_string_lossy().into(), vec![7; 32]).unwrap();
        assert_eq!(again.status().unwrap().device_id.as_deref(), Some("d1"));
        assert!(!again.status().unwrap().unlocked);
        std::fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn files_seal_and_open_through_the_exported_functions() {
        let dir = std::env::temp_dir().join(format!("ilov3u-ffi-{}", ilov3u_core::uuid_v4().unwrap()));
        std::fs::create_dir_all(&dir).unwrap();
        let (plain, sealed, out) = (dir.join("in"), dir.join("sealed"), dir.join("out"));
        let data: Vec<u8> = (0..200_000u32).map(|i| (i % 251) as u8).collect();
        std::fs::write(&plain, &data).unwrap();
        let p = |x: &std::path::Path| x.to_string_lossy().into_owned();
        let reference = seal_file(p(&plain), p(&sealed)).unwrap();
        open_file(reference.clone(), p(&sealed), p(&out)).unwrap();
        assert_eq!(std::fs::read(&out).unwrap(), data);
        let mut bytes = std::fs::read(&sealed).unwrap();
        bytes[10] ^= 1;
        std::fs::write(&sealed, &bytes).unwrap();
        assert!(matches!(open_file(reference, p(&sealed), p(&out)), Err(CoreError::Crypto { .. })));
        std::fs::remove_dir_all(&dir).unwrap();
    }
}
