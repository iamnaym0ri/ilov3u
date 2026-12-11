//! Linking a new device with an old one to hand (ENCRYPTION.md §2, "Adding and removing devices").
//!
//! 1. **The offer.** The old device shows a QR code: `0x01 || one-time X25519 key (32) || link
//!    secret (16) || account key (32)`. The server relays the channel under the offer id,
//!    HKDF-SHA256(empty salt, ikm = link secret, info `ilov3u/link/v1 id`), 16 bytes.
//! 2. **The accept.** The new device scans it, makes its own one-time X25519 key, and replies
//!    `0x01 || its key (32) || confirm tag (32)`.
//! 3. **The keys.** Both sides compute the X25519 shared secret (refused if it isn't contributory)
//!    and, from it, HKDF-SHA256 with the link secret as salt and `transcript = ilov3u link v1 ||
//!    offer key || reply key` appended to each info: the confirm key (`ilov3u/link/v1 confirm`),
//!    the channel key (`.. key`, 32) and nonce (`.. nonce`, 12). The confirm tag is
//!    HMAC-SHA256(confirm key, transcript). The old device checks it, then sends `0x01 ||
//!    AES-256-GCM(channel key, nonce, ad = transcript, account id (u16 length || UTF-8) || account
//!    key seed (32) || backup key (32))`.
//! 4. The new device opens it and checks the account key against the one in the QR code.
//!
//! The server never sees the link secret, so a server that swaps either one-time key can't make a
//! confirm tag or read the keys; and the one-time keys mean a photo of the QR code alone, later,
//! doesn't open recorded traffic.

use hmac::{Hmac, KeyInit, Mac};
use sha2::Sha256;
use x25519_dalek::{PublicKey, StaticSecret};
use zeroize::Zeroizing;

use crate::aead::{hkdf, open, seal};
use crate::cert::account_public_key;
use crate::encoding::{put_id, Reader};
use crate::CryptoError;

/// The version byte of the QR payload, the reply and the sealed keys.
pub const LINK_VERSION: u8 = 1;
/// The QR payload's length.
pub const QR_LEN: usize = 1 + 32 + 16 + 32;
/// The reply's length.
pub const REPLY_LEN: usize = 1 + 32 + 32;
/// The transcript's label.
pub const TRANSCRIPT_LABEL: &[u8] = b"ilov3u link v1";

/// What the old device sends: the account's keys.
pub struct LinkedKeys {
    /// The account.
    pub account_id: String,
    /// The account key's 32-byte seed.
    pub account_seed: Zeroizing<[u8; 32]>,
    /// The backup key.
    pub backup_key: Zeroizing<[u8; 32]>,
}

/// The keys both sides derive once they hold both one-time public keys.
struct ChannelKeys {
    transcript: Vec<u8>,
    confirm: Zeroizing<[u8; 32]>,
    key: Zeroizing<[u8; 32]>,
    nonce: [u8; 12],
}

fn channel_keys(
    own: &StaticSecret,
    their: &[u8; 32],
    link_secret: &[u8; 16],
    offer_key: &[u8; 32],
    reply_key: &[u8; 32],
) -> Result<ChannelKeys, CryptoError> {
    let shared = own.diffie_hellman(&PublicKey::from(*their));
    if !shared.was_contributory() {
        return Err(CryptoError::Format);
    }
    let mut transcript = TRANSCRIPT_LABEL.to_vec();
    transcript.extend_from_slice(offer_key);
    transcript.extend_from_slice(reply_key);
    let info = |label: &[u8]| [label, transcript.as_slice()].concat();
    Ok(ChannelKeys {
        confirm: hkdf::<32>(link_secret, shared.as_bytes(), &info(b"ilov3u/link/v1 confirm")),
        key: hkdf::<32>(link_secret, shared.as_bytes(), &info(b"ilov3u/link/v1 key")),
        nonce: *hkdf::<12>(link_secret, shared.as_bytes(), &info(b"ilov3u/link/v1 nonce")),
        transcript,
    })
}

fn confirm_tag(keys: &ChannelKeys) -> Hmac<Sha256> {
    let mut mac = <Hmac<Sha256> as KeyInit>::new_from_slice(keys.confirm.as_slice()).expect("HMAC takes any key length");
    mac.update(&keys.transcript);
    mac
}

/// The relay id for a link secret.
pub fn offer_id(link_secret: &[u8; 16]) -> [u8; 16] {
    *hkdf::<16>(&[], link_secret, b"ilov3u/link/v1 id")
}

/// The old device's side.
pub struct LinkOffer {
    secret: StaticSecret,
    link_secret: Zeroizing<[u8; 16]>,
    account_key: [u8; 32],
}

impl LinkOffer {
    /// An offer from a one-time X25519 secret and a link secret (both random, from the caller),
    /// for the account whose key the QR code names.
    pub fn new(one_time_secret: [u8; 32], link_secret: [u8; 16], account_key: [u8; 32]) -> Self {
        LinkOffer { secret: StaticSecret::from(one_time_secret), link_secret: Zeroizing::new(link_secret), account_key }
    }

    /// The one-time public key.
    pub fn public_key(&self) -> [u8; 32] {
        PublicKey::from(&self.secret).to_bytes()
    }

    /// The QR code's payload.
    pub fn qr(&self) -> Vec<u8> {
        let mut out = Vec::with_capacity(QR_LEN);
        out.push(LINK_VERSION);
        out.extend_from_slice(&self.public_key());
        out.extend_from_slice(self.link_secret.as_slice());
        out.extend_from_slice(&self.account_key);
        out
    }

    /// The relay id.
    pub fn offer_id(&self) -> [u8; 16] {
        offer_id(&self.link_secret)
    }

    /// Checks the new device's reply and seals the account's keys to it. [`CryptoError::Mac`]
    /// means the reply didn't come from whoever scanned the QR code.
    pub fn seal_keys(&self, reply: &[u8], keys: &LinkedKeys) -> Result<Vec<u8>, CryptoError> {
        if reply.len() != REPLY_LEN || reply[0] != LINK_VERSION {
            return Err(CryptoError::Format);
        }
        let reply_key: [u8; 32] = reply[1..33].try_into().expect("length checked");
        let channel = channel_keys(&self.secret, &reply_key, &self.link_secret, &self.public_key(), &reply_key)?;
        confirm_tag(&channel).verify_slice(&reply[33..]).map_err(|_| CryptoError::Mac)?;
        let mut payload = Zeroizing::new(Vec::with_capacity(2 + keys.account_id.len() + 64));
        put_id(&mut payload, &keys.account_id)?;
        payload.extend_from_slice(keys.account_seed.as_slice());
        payload.extend_from_slice(keys.backup_key.as_slice());
        let mut out = vec![LINK_VERSION];
        out.extend_from_slice(&seal(&channel.key, &channel.nonce, &channel.transcript, &payload));
        Ok(out)
    }
}

/// The QR code, as the new device reads it.
pub struct LinkQr {
    /// The old device's one-time key.
    pub offer_key: [u8; 32],
    link_secret: Zeroizing<[u8; 16]>,
    /// The account key the keys must match.
    pub account_key: [u8; 32],
}

impl LinkQr {
    /// Parses a scanned QR payload.
    pub fn parse(qr: &[u8]) -> Result<Self, CryptoError> {
        let mut r = Reader::new(qr);
        if r.u8()? != LINK_VERSION {
            return Err(CryptoError::Format);
        }
        let parsed = LinkQr { offer_key: r.array()?, link_secret: Zeroizing::new(r.array()?), account_key: r.array()? };
        r.finish()?;
        Ok(parsed)
    }

    /// The relay id.
    pub fn offer_id(&self) -> [u8; 16] {
        offer_id(&self.link_secret)
    }

    /// The new device's reply, from its own one-time X25519 secret (random, from the caller), and
    /// the channel that opens the keys.
    pub fn accept(&self, one_time_secret: [u8; 32]) -> Result<(Vec<u8>, LinkChannel), CryptoError> {
        let secret = StaticSecret::from(one_time_secret);
        let reply_key = PublicKey::from(&secret).to_bytes();
        let channel = channel_keys(&secret, &self.offer_key, &self.link_secret, &self.offer_key, &reply_key)?;
        let mut reply = vec![LINK_VERSION];
        reply.extend_from_slice(&reply_key);
        reply.extend_from_slice(&confirm_tag(&channel).finalize().into_bytes());
        Ok((reply, LinkChannel { channel, account_key: self.account_key }))
    }
}

/// The new device's end of the channel.
pub struct LinkChannel {
    channel: ChannelKeys,
    account_key: [u8; 32],
}

impl LinkChannel {
    /// The transcript (for the vectors).
    pub fn transcript(&self) -> &[u8] {
        &self.channel.transcript
    }

    /// Opens the account's keys and checks the account key is the one the QR code named.
    pub fn open_keys(&self, sealed: &[u8]) -> Result<LinkedKeys, CryptoError> {
        if sealed.first() != Some(&LINK_VERSION) {
            return Err(CryptoError::Format);
        }
        let payload =
            Zeroizing::new(open(&self.channel.key, &self.channel.nonce, &self.channel.transcript, &sealed[1..])?);
        let mut r = Reader::new(&payload);
        let account_id = r.id()?;
        let keys = LinkedKeys {
            account_id,
            account_seed: Zeroizing::new(r.array()?),
            backup_key: Zeroizing::new(r.array()?),
        };
        r.finish()?;
        if account_public_key(&keys.account_seed) != self.account_key {
            return Err(CryptoError::Format);
        }
        Ok(keys)
    }
}
