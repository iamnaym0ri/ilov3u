//! The safety code and its QR payload (ENCRYPTION.md §5). Signal's numeric fingerprint, adapted
//! to ilov3u's Ed25519 account keys.
//!
//! Each person's half: start from `version (u16 = 0) || account key (32) || account id (UTF-8)`,
//! then 5,200 times replace it with SHA-512(it || account key). The first 30 bytes, read as six
//! 5-byte big-endian numbers, each taken mod 100,000 and written as 5 digits, give 30 digits. The
//! two halves are sorted, so both phones show the same 60 digits, in 12 groups of 5.
//!
//! The QR code holds `version (1) || this phone's own account key (32) || the partner account key
//! this phone holds (32)`. Scanning the partner's code checks both directions at once.

use sha2::{Digest, Sha512};

use crate::CryptoError;

/// SHA-512 rounds per half.
pub const ITERATIONS: usize = 5200;
/// The fingerprint version that starts the hash input.
pub const FINGERPRINT_VERSION: u16 = 0;
/// The QR payload's version byte.
pub const QR_VERSION: u8 = 1;
/// The QR payload's length.
pub const QR_LEN: usize = 1 + 32 + 32;

/// One person's 30 digits.
pub fn fingerprint(account_id: &str, account_key: &[u8; 32]) -> String {
    let mut input = Vec::with_capacity(2 + 32 + account_id.len());
    input.extend_from_slice(&FINGERPRINT_VERSION.to_be_bytes());
    input.extend_from_slice(account_key);
    input.extend_from_slice(account_id.as_bytes());
    let mut hash = input;
    for _ in 0..ITERATIONS {
        let mut h = Sha512::new();
        h.update(&hash);
        h.update(account_key);
        hash = h.finalize().to_vec();
    }
    let mut digits = String::with_capacity(30);
    for chunk in hash[..30].chunks(5) {
        let value = chunk.iter().fold(0u64, |acc, &b| (acc << 8) | u64::from(b));
        digits.push_str(&format!("{:05}", value % 100_000));
    }
    digits
}

/// The 60-digit safety code for a couple, the same on both phones.
pub fn safety_code(my_id: &str, my_key: &[u8; 32], partner_id: &str, partner_key: &[u8; 32]) -> String {
    let mine = fingerprint(my_id, my_key);
    let theirs = fingerprint(partner_id, partner_key);
    if mine <= theirs { mine + &theirs } else { theirs + &mine }
}

/// Splits a code into groups of 5 digits with spaces, as the phone shows it.
pub fn format_code(code: &str) -> String {
    code.as_bytes()
        .chunks(5)
        .map(|g| core::str::from_utf8(g).unwrap_or(""))
        .collect::<Vec<_>>()
        .join(" ")
}

/// The bytes this phone's QR code holds.
pub fn qr_payload(own_key: &[u8; 32], partner_key_held: &[u8; 32]) -> Vec<u8> {
    let mut out = Vec::with_capacity(QR_LEN);
    out.push(QR_VERSION);
    out.extend_from_slice(own_key);
    out.extend_from_slice(partner_key_held);
    out
}

/// What a scan of the partner's QR code found.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ScanResult {
    /// Both phones hold the same two keys: mark verified.
    Match,
    /// The keys differ. `their_key` is set when the partner's own key isn't the one this phone
    /// holds for them; `my_key` when the partner's phone holds a different key for me.
    Mismatch {
        /// The partner's key, as their phone shows it, differs from the one pinned here.
        their_key: bool,
        /// The key the partner's phone holds for me differs from my own.
        my_key: bool,
    },
}

/// Checks a scanned QR payload against the keys this phone holds.
pub fn verify_scan(payload: &[u8], my_key: &[u8; 32], partner_key_held: &[u8; 32]) -> Result<ScanResult, CryptoError> {
    if payload.len() != QR_LEN || payload[0] != QR_VERSION {
        return Err(CryptoError::Format);
    }
    let their_key = &payload[1..33] != partner_key_held;
    let my_key = &payload[33..65] != my_key;
    Ok(if their_key || my_key { ScanResult::Mismatch { their_key, my_key } } else { ScanResult::Match })
}
