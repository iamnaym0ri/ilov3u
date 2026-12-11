//! ilov3u's MLS layer over OpenMLS (ENCRYPTION.md §2, §4).
//!
//! - [`accounts`]: the space's two account keys in a group-context extension; the credential
//!   check (a valid device certificate whose account key is one of the two) and the limits (2
//!   accounts, 5 devices each).
//! - [`device`]: a device's signature key, certificate and key packages (10 one-time ones plus a
//!   last-resort one, 30 days each).
//! - [`space`]: one group per space: founding it at pairing, joining by Welcome or by external
//!   commit (recovery), adding and removing your own devices, updates, messages, and the commit
//!   rules every receiver enforces.
//!
//! Every function takes an OpenMLS provider: `ilov3u-store`'s on the device, OpenMLS's in-memory
//! one in tests. Pairing's and linking's own cryptography (the MACs, the sealed card, the X25519
//! channel) is in `ilov3u_crypto::{pairing, link}`.

#![forbid(unsafe_code)]

pub mod accounts;
pub mod device;
pub mod space;

use ilov3u_crypto::CryptoError;
use openmls::prelude::*;

pub use accounts::{check_credential, SpaceAccounts, ACCOUNT_KEYS_EXTENSION};
pub use device::Device;
pub use openmls;
pub use space::{Incoming, Member, Outgoing, Restored, SecurityWarning, Space};

/// MLS_128_DHKEMX25519_AES128GCM_SHA256_Ed25519 (0x0001), MLS's mandatory-to-implement suite.
pub const CIPHERSUITE: Ciphersuite = Ciphersuite::MLS_128_DHKEMX25519_AES128GCM_SHA256_Ed25519;
/// Past epochs a device keeps secrets for, to read late messages.
pub const MAX_PAST_EPOCHS: usize = 5;
/// Accounts in a space.
pub const MAX_ACCOUNTS: usize = 2;
/// Devices per account (ENCRYPTION.md decision 14, recommendation (a)).
pub const MAX_DEVICES_PER_ACCOUNT: usize = 5;
/// One-time key packages a device keeps on the server, besides its last-resort one.
pub const KEY_PACKAGE_COUNT: usize = 10;
/// How long a key package lasts: 30 days.
pub const KEY_PACKAGE_LIFETIME_SECS: u64 = 30 * 24 * 60 * 60;
/// The leaf-time extension (phase 6c, ENCRYPTION.md §12.4): a leaf node extension holding when its
/// device made that leaf (Unix seconds, 8 bytes big-endian), signed with the leaf like the rest of
/// it. Every commit a device makes carries one in its new leaf, so every member can tell how long
/// ago each device last changed its leaf.
pub const LEAF_TIME_EXTENSION: u16 = 0xF0A2;
/// A device whose leaf hasn't changed for this long is away (phase 6c, ENCRYPTION.md §12.4): any
/// member's next commit removes it, and it rejoins as itself when it opens. Every device in use
/// changes its leaf at least weekly (the core's leaf Update), so only a device unopened for a
/// month gets here.
pub const AWAY_SECS: u64 = 30 * 24 * 60 * 60;
/// How much sooner than [`AWAY_SECS`] a receiver still takes an away removal: phones' clocks differ.
pub const AWAY_MARGIN_SECS: u64 = 2 * 24 * 60 * 60;

/// The time the leaf-time extension and the away rule use: Unix seconds.
pub mod clock {
    /// Now, in Unix seconds (moved by [`shift`] in tests).
    pub fn now() -> u64 {
        let t = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0);
        #[cfg(feature = "test-hooks")]
        let t = t.saturating_add_signed(SHIFT.with(std::cell::Cell::get));
        t
    }

    // The tests' clock (`test-hooks` only, never in the app's build): each test thread moves its own.
    #[cfg(feature = "test-hooks")]
    thread_local! {
        static SHIFT: std::cell::Cell<i64> = const { std::cell::Cell::new(0) };
    }

    /// Moves this thread's clock by `secs` (`test-hooks`, never in the app).
    #[cfg(feature = "test-hooks")]
    #[doc(hidden)]
    pub fn shift(secs: i64) {
        SHIFT.with(|c| c.set(c.get() + secs));
    }
}

/// Why a device refused a Welcome, a commit, a proposal or a key package. Each is shown as a
/// security warning in the space.
#[derive(Debug, Clone, Copy, PartialEq, Eq, thiserror::Error)]
pub enum Refusal {
    /// The credential isn't a basic credential holding a valid device certificate.
    #[error("a device certificate does not verify")]
    BadCertificate,
    /// The certificate names a different signature key from the one the leaf uses.
    #[error("a certificate's device key is not its leaf's signature key")]
    KeyMismatch,
    /// The certificate's account key isn't one of the space's two.
    #[error("a device belongs to an account outside the space")]
    UnknownAccount,
    /// The account-key extension is missing or malformed.
    #[error("the space's account keys are missing or malformed")]
    BadAccountKeys,
    /// The account keys aren't the ones this device pinned, or a commit changes them.
    #[error("the space's account keys changed")]
    AccountKeysChanged,
    /// This device's own account isn't one of the space's.
    #[error("this device's account is not in the space")]
    OwnAccountMissing,
    /// More than 2 accounts.
    #[error("more than two accounts")]
    TooManyAccounts,
    /// More than 5 devices on one account.
    #[error("more than five devices on one account")]
    TooManyDevices,
    /// The same device twice.
    #[error("the same device appears twice")]
    DuplicateDevice,
    /// A device added or removed a device of the other account.
    #[error("a device changed the other account's devices")]
    OtherAccountsDevice,
    /// An update changed a leaf into another device.
    #[error("an update replaced a leaf with another device")]
    NotOwnLeaf,
    /// A proposal type ilov3u never uses (pre-shared keys, re-init, extension changes, custom).
    #[error("a proposal of a kind the space doesn't use")]
    ProposalNotAllowed,
    /// A partner-assisted restore that breaks its rules: the committer's own key changed, more
    /// than the other key changed, an old device of the replaced key stayed, or a device was added
    /// under any key but the new one.
    #[error("a restore that breaks the rules")]
    BadRestore,
    /// An external join removed a device other than its own old leaf (QC6 F1): it may remove at
    /// most one leaf, the one with its own signature key.
    #[error("an external join removed another device")]
    ExternalRemoval,
    /// A message from outside the group.
    #[error("a message from outside the group")]
    ExternalSender,
    /// Another ciphersuite.
    #[error("another ciphersuite")]
    WrongCiphersuite,
}

/// What can go wrong in this layer.
#[derive(Debug, thiserror::Error)]
pub enum MlsError {
    /// A security check refused something.
    #[error("refused: {0}")]
    Refused(#[from] Refusal),
    /// ilov3u-crypto refused something.
    #[error("crypto: {0}")]
    Crypto(#[from] CryptoError),
    /// Not a message of the expected kind, or malformed.
    #[error("malformed message")]
    Format,
    /// The device, member or group wasn't found.
    #[error("not found")]
    NotFound,
    /// A commit of this device's still waits for the server.
    #[error("a commit is pending")]
    PendingCommit,
    /// Pairing needs at least one of the partner's devices.
    #[error("no key package from the partner's devices")]
    NoPartnerDevice,
    /// OpenMLS refused something.
    #[error("openmls: {0}")]
    OpenMls(String),
}

pub(crate) fn openmls_err(e: impl core::fmt::Debug) -> MlsError {
    MlsError::OpenMls(format!("{e:?}"))
}

/// The settings for joining a space's group: handshake messages encrypted (OpenMLS's
/// mixed-ciphertext policy: outgoing always encrypted, incoming may be public, as external joins
/// must be), the ratchet tree in Welcomes, and 5 past epochs.
pub fn join_config() -> MlsGroupJoinConfig {
    MlsGroupJoinConfig::builder()
        .wire_format_policy(MIXED_CIPHERTEXT_WIRE_FORMAT_POLICY)
        .use_ratchet_tree_extension(true)
        .max_past_epochs(MAX_PAST_EPOCHS)
        .build()
}
