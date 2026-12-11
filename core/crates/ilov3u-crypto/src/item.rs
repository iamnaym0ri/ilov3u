//! Sealing one version of an item (ENCRYPTION.md §3).
//!
//! The author's device makes a random 256-bit key per item version. HKDF-SHA256, salted with the
//! item id, turns it into:
//! - a 256-bit AES key (info `ilov3u/item/v1 key`);
//! - a 96-bit nonce (info `ilov3u/item/v1 nonce`);
//! - a 256-bit key commitment (info `ilov3u/item/v1 commitment`).
//!
//! The plaintext is padded with [`crate::pad`] and sealed with AES-256-GCM. The additional data is
//! `ilov3u/item/v1`, then the space id, the item id, the version (u32), the author's account id and
//! the author's device id (each id length-prefixed). The server stores the ciphertext and the
//! commitment; opening checks the commitment before anything else, which makes the scheme
//! key-committing (AES-GCM alone is not). Each key seals exactly one plaintext, so a nonce never
//! repeats.

use subtle::ConstantTimeEq;
use zeroize::Zeroizing;

use crate::aead::{hkdf, open, seal, TAG_LEN};
use crate::encoding::put_id;
use crate::pad::{pad, unpad};
use crate::CryptoError;

/// The label that starts the additional data.
pub const LABEL: &[u8] = b"ilov3u/item/v1";

/// Who wrote which version of which item, in which space: everything bound into the additional
/// data.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ItemContext {
    /// The space (the couple) the item belongs to.
    pub space_id: String,
    /// The item's id. It also salts the key derivation.
    pub item_id: String,
    /// The version: each edit is a new version with a new key.
    pub version: u32,
    /// The author's account id.
    pub author_account: String,
    /// The author's device id.
    pub author_device: String,
}

impl ItemContext {
    /// The additional data for AES-GCM.
    pub fn additional_data(&self) -> Result<Vec<u8>, CryptoError> {
        let mut ad = Vec::with_capacity(64);
        ad.extend_from_slice(LABEL);
        put_id(&mut ad, &self.space_id)?;
        put_id(&mut ad, &self.item_id)?;
        ad.extend_from_slice(&self.version.to_be_bytes());
        put_id(&mut ad, &self.author_account)?;
        put_id(&mut ad, &self.author_device)?;
        Ok(ad)
    }
}

/// The three values derived from an item key.
pub struct ItemKeys {
    /// The AES-256-GCM key.
    pub enc_key: Zeroizing<[u8; 32]>,
    /// The AES-GCM nonce.
    pub nonce: [u8; 12],
    /// The key commitment the server stores beside the ciphertext.
    pub commitment: [u8; 32],
}

/// Derives the AES key, the nonce and the key commitment from an item key.
pub fn derive(item_key: &[u8; 32], item_id: &str) -> ItemKeys {
    let salt = item_id.as_bytes();
    ItemKeys {
        enc_key: hkdf::<32>(salt, item_key, b"ilov3u/item/v1 key"),
        nonce: *hkdf::<12>(salt, item_key, b"ilov3u/item/v1 nonce"),
        commitment: *hkdf::<32>(salt, item_key, b"ilov3u/item/v1 commitment"),
    }
}

/// The key commitment for an item key: what the server stores, and what [`open`] checks.
pub fn commitment(item_key: &[u8; 32], item_id: &str) -> [u8; 32] {
    derive(item_key, item_id).commitment
}

/// Checks an item key against a stored commitment, in constant time.
pub fn verify_commitment(item_key: &[u8; 32], item_id: &str, stored: &[u8]) -> Result<(), CryptoError> {
    if bool::from(commitment(item_key, item_id).as_slice().ct_eq(stored)) {
        Ok(())
    } else {
        Err(CryptoError::Commitment)
    }
}

/// A sealed item version: what the server stores.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SealedItem {
    /// The padded plaintext under AES-256-GCM, tag appended.
    pub ciphertext: Vec<u8>,
    /// The key commitment.
    pub commitment: [u8; 32],
}

/// Seals one item version.
pub fn seal_item(item_key: &[u8; 32], ctx: &ItemContext, plaintext: &[u8]) -> Result<SealedItem, CryptoError> {
    let keys = derive(item_key, &ctx.item_id);
    let ad = ctx.additional_data()?;
    let padded = Zeroizing::new(pad(plaintext));
    Ok(SealedItem { ciphertext: seal(&keys.enc_key, &keys.nonce, &ad, &padded), commitment: keys.commitment })
}

/// Opens one item version: checks the commitment, then decrypts, then removes the padding.
pub fn open_item(
    item_key: &[u8; 32],
    ctx: &ItemContext,
    ciphertext: &[u8],
    stored_commitment: &[u8],
) -> Result<Vec<u8>, CryptoError> {
    verify_commitment(item_key, &ctx.item_id, stored_commitment)?;
    if ciphertext.len() < TAG_LEN {
        return Err(CryptoError::Decrypt);
    }
    let keys = derive(item_key, &ctx.item_id);
    let padded = Zeroizing::new(open(&keys.enc_key, &keys.nonce, &ctx.additional_data()?, ciphertext)?);
    Ok(unpad(&padded)?.to_vec())
}

/// The SHA-256 of a ciphertext, which travels with the key in the MLS message so the server can't
/// swap the ciphertext.
pub fn ciphertext_hash(ciphertext: &[u8]) -> [u8; 32] {
    crate::sha256(ciphertext)
}

/// Checks a ciphertext against the hash that came with its key, in constant time.
pub fn verify_ciphertext_hash(ciphertext: &[u8], expected: &[u8]) -> Result<(), CryptoError> {
    if bool::from(ciphertext_hash(ciphertext).as_slice().ct_eq(expected)) {
        Ok(())
    } else {
        Err(CryptoError::Format)
    }
}
