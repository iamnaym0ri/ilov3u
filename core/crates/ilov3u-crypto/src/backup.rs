//! Wrapping item keys into the key backup (ENCRYPTION.md §4).
//!
//! Every item key a person's devices learn is wrapped under that person's 256-bit backup key and
//! stored on the server, one record per item version. A record is
//! `1 (version) || salt (32) || AES-256-GCM(item key) (48)`, 81 bytes. The salt is fresh random
//! bytes per record; HKDF-SHA256 over the backup key with that salt gives the AES key
//! (info `ilov3u/backup/v1 key`) and the nonce (info `ilov3u/backup/v1 nonce`), so no nonce
//! repeats under one key however many records there are. The additional data is
//! `ilov3u/backup/v1`, the item id (length-prefixed) and the version (u32).

use zeroize::Zeroizing;

use crate::aead::{hkdf, open, seal};
use crate::encoding::{put_id, Reader};
use crate::CryptoError;

/// The label that starts the additional data.
pub const LABEL: &[u8] = b"ilov3u/backup/v1";
/// The record format's version byte.
pub const RECORD_VERSION: u8 = 1;
/// A record's length in bytes.
pub const RECORD_LEN: usize = 1 + 32 + 32 + 16;

/// The additional data for one record.
pub fn additional_data(item_id: &str, version: u32) -> Result<Vec<u8>, CryptoError> {
    let mut ad = LABEL.to_vec();
    put_id(&mut ad, item_id)?;
    ad.extend_from_slice(&version.to_be_bytes());
    Ok(ad)
}

fn keys(backup_key: &[u8; 32], salt: &[u8; 32]) -> (Zeroizing<[u8; 32]>, [u8; 12]) {
    (hkdf::<32>(salt, backup_key, b"ilov3u/backup/v1 key"), *hkdf::<12>(salt, backup_key, b"ilov3u/backup/v1 nonce"))
}

/// Wraps one item key. `salt` must be fresh random bytes.
pub fn wrap_item_key(
    backup_key: &[u8; 32],
    salt: &[u8; 32],
    item_id: &str,
    version: u32,
    item_key: &[u8; 32],
) -> Result<Vec<u8>, CryptoError> {
    let (key, nonce) = keys(backup_key, salt);
    let mut record = Vec::with_capacity(RECORD_LEN);
    record.push(RECORD_VERSION);
    record.extend_from_slice(salt);
    record.extend_from_slice(&seal(&key, &nonce, &additional_data(item_id, version)?, item_key));
    Ok(record)
}

/// Unwraps one record made by [`wrap_item_key`].
pub fn unwrap_item_key(
    backup_key: &[u8; 32],
    item_id: &str,
    version: u32,
    record: &[u8],
) -> Result<Zeroizing<[u8; 32]>, CryptoError> {
    if record.len() != RECORD_LEN {
        return Err(CryptoError::Format);
    }
    let mut r = Reader::new(record);
    if r.u8()? != RECORD_VERSION {
        return Err(CryptoError::Format);
    }
    let salt: [u8; 32] = r.array()?;
    let (key, nonce) = keys(backup_key, &salt);
    let plain = Zeroizing::new(open(&key, &nonce, &additional_data(item_id, version)?, r.rest())?);
    let mut item_key = Zeroizing::new([0u8; 32]);
    item_key.copy_from_slice(plain.get(..32).ok_or(CryptoError::Format)?);
    Ok(item_key)
}
