//! Pairing, the crypto side (ENCRYPTION.md §2, ACCOUNTS.md §3).
//!
//! The invite link carries a 128-bit secret in its `#fragment`, which never reaches the server.
//! HKDF-SHA256 (empty salt, ikm = the secret) gives three values:
//! - the **invite id** (16 bytes, info `ilov3u/invite/v1 id`): the only part the server sees;
//! - the **MAC key** (32, info `ilov3u/invite/v1 mac`);
//! - the **card key** (32, info `ilov3u/invite/v1 card`).
//!
//! **The account-key MAC.** Each side sends its account key with HMAC-SHA256 under the MAC key over
//! `ilov3u pairing v1 || role || invite id || account id (u16 length || UTF-8) || account key`,
//! where the role is `a` for the inviter and `b` for the joiner. The other side checks it, so a
//! server that swaps either key, or replays one side's MAC as the other's, fails the check.
//!
//! **The sealed card.** The inviter's name and picture, as the app encodes them, padded with Padmé
//! and sealed with AES-256-GCM under the card key: `0x01 || nonce (12) || ciphertext`, with
//! `ilov3u card v1 || invite id` as additional data. The nonce is random (the caller passes it).

use hmac::{Hmac, KeyInit, Mac};
use sha2::Sha256;
use zeroize::Zeroizing;

use crate::aead::{hkdf, open, seal, TAG_LEN};
use crate::encoding::put_id;
use crate::{pad, CryptoError};

/// The invite secret's length: 128 bits.
pub const INVITE_SECRET_LEN: usize = 16;
/// The invite id's length.
pub const INVITE_ID_LEN: usize = 16;
/// The account-key MAC's length.
pub const MAC_LEN: usize = 32;
/// The sealed card's version byte.
pub const CARD_VERSION: u8 = 1;
/// The label every account-key MAC starts with.
pub const MAC_LABEL: &[u8] = b"ilov3u pairing v1";
/// The label the card's additional data starts with.
pub const CARD_LABEL: &[u8] = b"ilov3u card v1";

/// Which side of the pairing a MAC speaks for.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Role {
    /// The person who made the invite (seat `a`).
    Inviter,
    /// The person who opened it (seat `b`).
    Joiner,
}

impl Role {
    fn byte(self) -> u8 {
        match self {
            Role::Inviter => b'a',
            Role::Joiner => b'b',
        }
    }
}

/// The three values derived from an invite secret.
pub struct InviteKeys {
    /// What the server sees and stores the invite under.
    pub invite_id: [u8; INVITE_ID_LEN],
    mac_key: Zeroizing<[u8; 32]>,
    card_key: Zeroizing<[u8; 32]>,
}

impl InviteKeys {
    /// Derives the invite id, MAC key and card key from the secret in the link.
    pub fn derive(secret: &[u8; INVITE_SECRET_LEN]) -> Self {
        let id = hkdf::<INVITE_ID_LEN>(&[], secret, b"ilov3u/invite/v1 id");
        InviteKeys {
            invite_id: *id,
            mac_key: hkdf::<32>(&[], secret, b"ilov3u/invite/v1 mac"),
            card_key: hkdf::<32>(&[], secret, b"ilov3u/invite/v1 card"),
        }
    }

    /// The MAC key (for the vectors).
    pub fn mac_key(&self) -> &[u8; 32] {
        &self.mac_key
    }

    /// The card key (for the vectors).
    pub fn card_key(&self) -> &[u8; 32] {
        &self.card_key
    }

    /// The bytes the MAC covers.
    pub fn mac_input(&self, role: Role, account_id: &str, account_key: &[u8; 32]) -> Result<Vec<u8>, CryptoError> {
        let mut input = MAC_LABEL.to_vec();
        input.push(role.byte());
        input.extend_from_slice(&self.invite_id);
        put_id(&mut input, account_id)?;
        input.extend_from_slice(account_key);
        Ok(input)
    }

    fn hmac(&self) -> Hmac<Sha256> {
        <Hmac<Sha256> as KeyInit>::new_from_slice(self.mac_key.as_slice()).expect("HMAC takes any key length")
    }

    /// The MAC one side sends with its account key.
    pub fn account_key_mac(&self, role: Role, account_id: &str, account_key: &[u8; 32]) -> Result<[u8; MAC_LEN], CryptoError> {
        let mut mac = self.hmac();
        mac.update(&self.mac_input(role, account_id, account_key)?);
        Ok(mac.finalize().into_bytes().into())
    }

    /// Checks the other side's MAC, in constant time. [`CryptoError::Mac`] means the key, the
    /// account id or the role isn't what the invite's holder sent: a swapped key, most likely.
    pub fn check_account_key_mac(
        &self,
        role: Role,
        account_id: &str,
        account_key: &[u8; 32],
        tag: &[u8],
    ) -> Result<(), CryptoError> {
        let mut mac = self.hmac();
        mac.update(&self.mac_input(role, account_id, account_key)?);
        mac.verify_slice(tag).map_err(|_| CryptoError::Mac)
    }

    /// The card's additional data.
    pub fn card_additional_data(&self) -> Vec<u8> {
        let mut ad = CARD_LABEL.to_vec();
        ad.extend_from_slice(&self.invite_id);
        ad
    }

    /// Seals the inviter's card (name and picture, as the app encodes them).
    pub fn seal_card(&self, nonce: &[u8; 12], card: &[u8]) -> Vec<u8> {
        let padded = Zeroizing::new(pad::pad(card));
        let mut out = vec![CARD_VERSION];
        out.extend_from_slice(nonce);
        out.extend_from_slice(&seal(&self.card_key, nonce, &self.card_additional_data(), &padded));
        out
    }

    /// Opens a sealed card.
    pub fn open_card(&self, sealed: &[u8]) -> Result<Vec<u8>, CryptoError> {
        if sealed.len() < 1 + 12 + TAG_LEN || sealed[0] != CARD_VERSION {
            return Err(CryptoError::Format);
        }
        let nonce: [u8; 12] = sealed[1..13].try_into().expect("length checked");
        let padded = Zeroizing::new(open(&self.card_key, &nonce, &self.card_additional_data(), &sealed[13..])?);
        Ok(pad::unpad(&padded)?.to_vec())
    }
}
