//! Device certificates (ENCRYPTION.md §2): the account key vouches for each of its devices' MLS
//! signature keys. The certificate is the identity in the device's MLS `BasicCredential`.
//!
//! The signed bytes are `ilov3u device v1` (16 ASCII bytes), then the body:
//! `account id || device id (each length-prefixed) || account key (32) || device signature key (32)
//! || issued at (u64, Unix seconds)`. The certificate is `1 (version) || body || signature (64)`.
//! Ed25519 (RFC 8032) is deterministic, so the same inputs always give the same certificate.
//! Verification is strict (no small-order keys, no malleable signatures).

use ed25519_dalek::{Signature, Signer, SigningKey, VerifyingKey};

use crate::encoding::{put_id, Reader};
use crate::CryptoError;

/// What the account key signs first.
pub const LABEL: &[u8] = b"ilov3u device v1";
/// The certificate's version byte.
pub const CERT_VERSION: u8 = 1;

/// A device certificate's contents.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DeviceCertificate {
    /// The account the device belongs to.
    pub account_id: String,
    /// The device.
    pub device_id: String,
    /// The account's Ed25519 public key, which signed this.
    pub account_key: [u8; 32],
    /// The device's MLS signature key (Ed25519, suite 0x0001).
    pub device_key: [u8; 32],
    /// When the certificate was made, in Unix seconds.
    pub issued_at: u64,
}

impl DeviceCertificate {
    fn body(&self) -> Result<Vec<u8>, CryptoError> {
        let mut body = Vec::with_capacity(80 + self.account_id.len() + self.device_id.len());
        put_id(&mut body, &self.account_id)?;
        put_id(&mut body, &self.device_id)?;
        body.extend_from_slice(&self.account_key);
        body.extend_from_slice(&self.device_key);
        body.extend_from_slice(&self.issued_at.to_be_bytes());
        Ok(body)
    }

    /// The bytes the account key signs.
    pub fn to_be_signed(&self) -> Result<Vec<u8>, CryptoError> {
        let mut tbs = LABEL.to_vec();
        tbs.extend_from_slice(&self.body()?);
        Ok(tbs)
    }
}

/// The public key for an account key's 32-byte seed.
pub fn account_public_key(account_seed: &[u8; 32]) -> [u8; 32] {
    SigningKey::from_bytes(account_seed).verifying_key().to_bytes()
}

/// Signs a certificate for one device.
pub fn certify_device(
    account_seed: &[u8; 32],
    account_id: &str,
    device_id: &str,
    device_key: &[u8; 32],
    issued_at: u64,
) -> Result<Vec<u8>, CryptoError> {
    VerifyingKey::from_bytes(device_key).map_err(|_| CryptoError::Format)?;
    let signing = SigningKey::from_bytes(account_seed);
    let cert = DeviceCertificate {
        account_id: account_id.to_owned(),
        device_id: device_id.to_owned(),
        account_key: signing.verifying_key().to_bytes(),
        device_key: *device_key,
        issued_at,
    };
    let signature = signing.sign(&cert.to_be_signed()?);
    let mut out = vec![CERT_VERSION];
    out.extend_from_slice(&cert.body()?);
    out.extend_from_slice(&signature.to_bytes());
    Ok(out)
}

/// Parses a certificate and checks its signature. The caller still checks that the account key is
/// one of the space's two.
pub fn verify_certificate(bytes: &[u8]) -> Result<DeviceCertificate, CryptoError> {
    let mut r = Reader::new(bytes);
    if r.u8()? != CERT_VERSION {
        return Err(CryptoError::Format);
    }
    let cert = DeviceCertificate {
        account_id: r.id()?,
        device_id: r.id()?,
        account_key: r.array()?,
        device_key: r.array()?,
        issued_at: r.u64()?,
    };
    let signature: [u8; 64] = r.array()?;
    r.finish()?;
    VerifyingKey::from_bytes(&cert.device_key).map_err(|_| CryptoError::Format)?;
    let account = VerifyingKey::from_bytes(&cert.account_key).map_err(|_| CryptoError::Signature)?;
    account
        .verify_strict(&cert.to_be_signed()?, &Signature::from_bytes(&signature))
        .map_err(|_| CryptoError::Signature)?;
    Ok(cert)
}
