//! The vault (ENCRYPTION.md §4): a person's account key, backup key, partner pin and "verified"
//! state, locked by their recovery key and kept on the server.
//!
//! The contents encode to 98 bytes:
//! `1 (version) || flags (bit 0: partner pinned, bit 1: verified) || account key seed (32)
//! || backup key (32) || partner's account key (32, zeros when none is pinned)`.
//!
//! The sealed vault is `1 (version) || salt (32) || AES-256-GCM(contents) (114)`. The salt is fresh
//! random bytes each time the vault is written; HKDF-SHA256 over the 128-bit recovery secret with
//! that salt gives the AES key (info `ilov3u/vault/v1 key`) and nonce (info `ilov3u/vault/v1 nonce`).
//! 128 random bits need no slow hashing. The additional data is `ilov3u/vault/v1` and the account id
//! (length-prefixed), so one person's vault can't stand in for another's.

use zeroize::{Zeroize, Zeroizing};

use crate::aead::{hkdf, open, seal};
use crate::encoding::{put_id, Reader};
use crate::CryptoError;

/// The label that starts the additional data.
pub const LABEL: &[u8] = b"ilov3u/vault/v1";
/// The version byte of the contents and of the sealed vault.
pub const VAULT_VERSION: u8 = 1;
/// The encoded contents' length.
pub const CONTENTS_LEN: usize = 2 + 32 * 3;
/// The sealed vault's length.
pub const SEALED_LEN: usize = 1 + 32 + CONTENTS_LEN + 16;

const PARTNER_PINNED: u8 = 1;
const VERIFIED: u8 = 2;

/// What the vault holds.
#[derive(Clone, PartialEq, Eq)]
pub struct VaultContents {
    /// The account key's 32-byte Ed25519 seed.
    pub account_key: [u8; 32],
    /// The backup key.
    pub backup_key: [u8; 32],
    /// The partner's account key as pinned at pairing, if paired.
    pub partner_account_key: Option<[u8; 32]>,
    /// Whether the two of you have checked the safety code. Only meaningful with a pinned key.
    pub partner_verified: bool,
}

impl core::fmt::Debug for VaultContents {
    fn fmt(&self, f: &mut core::fmt::Formatter<'_>) -> core::fmt::Result {
        f.debug_struct("VaultContents")
            .field("partner_pinned", &self.partner_account_key.is_some())
            .field("partner_verified", &self.partner_verified)
            .finish_non_exhaustive()
    }
}

impl Drop for VaultContents {
    fn drop(&mut self) {
        self.account_key.zeroize();
        self.backup_key.zeroize();
    }
}

impl VaultContents {
    /// The 98-byte encoding.
    pub fn encode(&self) -> Result<Zeroizing<Vec<u8>>, CryptoError> {
        if self.partner_verified && self.partner_account_key.is_none() {
            return Err(CryptoError::Format);
        }
        let mut flags = 0;
        if self.partner_account_key.is_some() {
            flags |= PARTNER_PINNED;
        }
        if self.partner_verified {
            flags |= VERIFIED;
        }
        let mut out = Zeroizing::new(Vec::with_capacity(CONTENTS_LEN));
        out.push(VAULT_VERSION);
        out.push(flags);
        out.extend_from_slice(&self.account_key);
        out.extend_from_slice(&self.backup_key);
        out.extend_from_slice(&self.partner_account_key.unwrap_or([0; 32]));
        Ok(out)
    }

    /// Parses the encoding, refusing unknown versions, unknown flags and non-zero filler.
    pub fn decode(bytes: &[u8]) -> Result<Self, CryptoError> {
        let mut r = Reader::new(bytes);
        if r.u8()? != VAULT_VERSION {
            return Err(CryptoError::Format);
        }
        let flags = r.u8()?;
        let contents = VaultContents {
            account_key: r.array()?,
            backup_key: r.array()?,
            partner_account_key: Some(r.array()?),
            partner_verified: flags & VERIFIED != 0,
        };
        r.finish()?;
        let pinned = flags & PARTNER_PINNED != 0;
        let mut contents = contents;
        if !pinned {
            if contents.partner_account_key != Some([0; 32]) || contents.partner_verified {
                return Err(CryptoError::Format);
            }
            contents.partner_account_key = None;
        }
        if flags & !(PARTNER_PINNED | VERIFIED) != 0 {
            return Err(CryptoError::Format);
        }
        Ok(contents)
    }
}

/// The additional data for one account's vault.
pub fn additional_data(account_id: &str) -> Result<Vec<u8>, CryptoError> {
    let mut ad = LABEL.to_vec();
    put_id(&mut ad, account_id)?;
    Ok(ad)
}

fn keys(recovery_secret: &[u8; 16], salt: &[u8; 32]) -> (Zeroizing<[u8; 32]>, [u8; 12]) {
    (hkdf::<32>(salt, recovery_secret, b"ilov3u/vault/v1 key"), *hkdf::<12>(salt, recovery_secret, b"ilov3u/vault/v1 nonce"))
}

/// Seals the vault. `salt` must be fresh random bytes.
pub fn seal_vault(
    recovery_secret: &[u8; 16],
    salt: &[u8; 32],
    account_id: &str,
    contents: &VaultContents,
) -> Result<Vec<u8>, CryptoError> {
    let (key, nonce) = keys(recovery_secret, salt);
    let mut sealed = Vec::with_capacity(SEALED_LEN);
    sealed.push(VAULT_VERSION);
    sealed.extend_from_slice(salt);
    sealed.extend_from_slice(&seal(&key, &nonce, &additional_data(account_id)?, &contents.encode()?));
    Ok(sealed)
}

/// Opens a vault made by [`seal_vault`].
pub fn open_vault(recovery_secret: &[u8; 16], account_id: &str, sealed: &[u8]) -> Result<VaultContents, CryptoError> {
    if sealed.len() != SEALED_LEN {
        return Err(CryptoError::Format);
    }
    let mut r = Reader::new(sealed);
    if r.u8()? != VAULT_VERSION {
        return Err(CryptoError::Format);
    }
    let salt: [u8; 32] = r.array()?;
    let (key, nonce) = keys(recovery_secret, &salt);
    let plain = Zeroizing::new(open(&key, &nonce, &additional_data(account_id)?, r.rest())?);
    VaultContents::decode(&plain)
}
