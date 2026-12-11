//! Sealing the core's on-device store (ENCRYPTION.md §6): every value is sealed with the store
//! key, which lives in the Keychain group the app and its extensions share.
//!
//! HKDF-SHA256 (empty salt, ikm = the store key) gives an index key (info `ilov3u/store/v1 index`)
//! and a value key (info `ilov3u/store/v1 value`).
//! - **Row keys** are HMAC-SHA256(index key, `ilov3u store v1 || table || name`), so the file shows
//!   neither group ids nor item ids.
//! - **Values** are `0x01 || nonce (12) || AES-256-GCM`, under a key per row
//!   (HKDF-SHA256(salt = row key, ikm = value key, info `ilov3u/store/v1 row`)), with
//!   `ilov3u store v1 || row key` as additional data, so a value moved to another row fails to
//!   open. The nonce is random for every write (the caller passes it); with a key per row, a
//!   collision would need two random nonces to match for the same row.

use hmac::{Hmac, KeyInit, Mac};
use sha2::Sha256;
use zeroize::Zeroizing;

use crate::aead::{hkdf, open, seal, TAG_LEN};
use crate::CryptoError;

/// The label row keys and additional data start with.
pub const LABEL: &[u8] = b"ilov3u store v1";
/// A sealed value's version byte.
pub const VALUE_VERSION: u8 = 1;

/// The keys derived from the store key.
pub struct StoreKeys {
    index: Zeroizing<[u8; 32]>,
    value: Zeroizing<[u8; 32]>,
}

impl StoreKeys {
    /// Derives the index and value keys.
    pub fn derive(store_key: &[u8; 32]) -> Self {
        StoreKeys {
            index: hkdf::<32>(&[], store_key, b"ilov3u/store/v1 index"),
            value: hkdf::<32>(&[], store_key, b"ilov3u/store/v1 value"),
        }
    }

    /// The row key for `name` in `table`.
    pub fn row_key(&self, table: u8, name: &[u8]) -> [u8; 32] {
        let mut mac = <Hmac<Sha256> as KeyInit>::new_from_slice(self.index.as_slice()).expect("HMAC takes any key length");
        mac.update(LABEL);
        mac.update(&[table]);
        mac.update(name);
        mac.finalize().into_bytes().into()
    }

    fn additional_data(row_key: &[u8; 32]) -> Vec<u8> {
        [LABEL, row_key.as_slice()].concat()
    }

    /// Seals a value for a row.
    pub fn seal(&self, row_key: &[u8; 32], nonce: &[u8; 12], value: &[u8]) -> Vec<u8> {
        let key = hkdf::<32>(row_key, self.value.as_slice(), b"ilov3u/store/v1 row");
        let mut out = Vec::with_capacity(1 + 12 + value.len() + TAG_LEN);
        out.push(VALUE_VERSION);
        out.extend_from_slice(nonce);
        out.extend_from_slice(&seal(&key, nonce, &Self::additional_data(row_key), value));
        out
    }

    /// Opens a row's value.
    pub fn open(&self, row_key: &[u8; 32], sealed: &[u8]) -> Result<Zeroizing<Vec<u8>>, CryptoError> {
        if sealed.len() < 1 + 12 + TAG_LEN || sealed[0] != VALUE_VERSION {
            return Err(CryptoError::Format);
        }
        let key = hkdf::<32>(row_key, self.value.as_slice(), b"ilov3u/store/v1 row");
        let nonce: [u8; 12] = sealed[1..13].try_into().expect("length checked");
        Ok(Zeroizing::new(open(&key, &nonce, &Self::additional_data(row_key), &sealed[13..])?))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn values_open_only_in_their_own_row_and_under_their_own_key() {
        let keys = StoreKeys::derive(&[7; 32]);
        let (a, b) = (keys.row_key(1, b"group"), keys.row_key(2, b"group"));
        assert_ne!(a, b, "the table is part of the row key");
        let sealed = keys.seal(&a, &[1; 12], b"epoch secrets");
        assert_eq!(keys.open(&a, &sealed).unwrap().as_slice(), b"epoch secrets");
        assert_eq!(keys.open(&b, &sealed).unwrap_err(), CryptoError::Decrypt);
        assert_eq!(StoreKeys::derive(&[8; 32]).open(&a, &sealed).unwrap_err(), CryptoError::Decrypt);
        let mut flipped = sealed.clone();
        flipped[20] ^= 1;
        assert_eq!(keys.open(&a, &flipped).unwrap_err(), CryptoError::Decrypt);
        assert_eq!(keys.open(&a, &sealed[..20]).unwrap_err(), CryptoError::Format);
    }
}
