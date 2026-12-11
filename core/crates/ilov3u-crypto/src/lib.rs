//! ilov3u's own cryptography (ENCRYPTION.md §3–§5).
//!
//! Every function here is pure: no I/O, no clock and no randomness. Callers pass in the random
//! bytes (keys, salts) and the time, so the same inputs always give the same bytes, the JSON
//! vectors in `core/vectors/` pin them, and the crate builds for `wasm32-unknown-unknown`.
//!
//! - [`item`]: sealing an item version (HKDF to a key, a nonce and a key commitment; Padmé;
//!   AES-256-GCM with the item's additional data).
//! - [`media`]: files in 64 KiB chunks, STREAM-style.
//! - [`backup`]: wrapping item keys under the backup key.
//! - [`vault`]: the account key, backup key and partner pin, locked by the recovery key.
//! - [`recovery`]: the recovery code (28 characters, checksum).
//! - [`safety`]: the safety code (60 digits) and its QR payload.
//! - [`cert`]: device certificates (Ed25519).
//! - [`pairing`]: the invite id, MAC key and card key; the account-key MAC; the sealed card.
//! - [`link`]: the one-time X25519 channel that moves the account's keys to a new device.
//! - [`store`]: row keys and sealed values for the on-device store.
//! - [`pad`]: Padmé.

#![forbid(unsafe_code)]
#![deny(missing_docs)]

pub mod backup;
pub mod cert;
mod encoding;
pub mod item;
pub mod link;
pub mod media;
pub mod pad;
pub mod pairing;
pub mod recovery;
pub mod safety;
pub mod store;
pub mod vault;

mod aead;

/// What can go wrong. Deliberately coarse: a caller learns that something failed and which
/// check refused it, never a partial plaintext.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CryptoError {
    /// AES-GCM refused the input: a wrong key, wrong additional data, or changed bytes.
    Decrypt,
    /// The key does not match the stored key commitment.
    Commitment,
    /// The padding after decryption is not canonical.
    Padding,
    /// The input has the wrong length, version or layout.
    Format,
    /// A recovery code's checksum does not match: a typo, most likely.
    Checksum,
    /// A signature does not verify.
    Signature,
    /// A MAC does not verify: during pairing or linking, a key that was swapped on the way.
    Mac,
    /// An id is longer than 65,535 bytes, or a file has more than 2^32 chunks.
    TooLong,
}

impl core::fmt::Display for CryptoError {
    fn fmt(&self, f: &mut core::fmt::Formatter<'_>) -> core::fmt::Result {
        f.write_str(match self {
            CryptoError::Decrypt => "decryption failed",
            CryptoError::Commitment => "key commitment mismatch",
            CryptoError::Padding => "bad padding",
            CryptoError::Format => "malformed input",
            CryptoError::Checksum => "checksum mismatch",
            CryptoError::Signature => "bad signature",
            CryptoError::Mac => "bad MAC",
            CryptoError::TooLong => "input too long",
        })
    }
}

impl std::error::Error for CryptoError {}

/// SHA-256, used for ciphertext and blob hashes.
pub fn sha256(data: &[u8]) -> [u8; 32] {
    use sha2::Digest;
    sha2::Sha256::digest(data).into()
}
