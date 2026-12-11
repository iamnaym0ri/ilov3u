//! The space's two account keys (ENCRYPTION.md §2), in an app-defined group-context extension,
//! and the credential checks every device runs on every member it meets.

use std::collections::BTreeMap;

use ilov3u_crypto::cert::{verify_certificate, DeviceCertificate};
use openmls::prelude::*;

use crate::{Refusal, MAX_ACCOUNTS, MAX_DEVICES_PER_ACCOUNT};

/// The extension's type: in MLS's private-use range (0xF000–0xFFFF).
pub const ACCOUNT_KEYS_EXTENSION: u16 = 0xF0A1;
const VERSION: u8 = 1;

/// The space's two account keys, seat `a` (the inviter) first.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct SpaceAccounts {
    /// Seat `a`.
    pub a: [u8; 32],
    /// Seat `b`.
    pub b: [u8; 32],
}

impl SpaceAccounts {
    /// The two keys, which must differ.
    pub fn new(a: [u8; 32], b: [u8; 32]) -> Result<Self, Refusal> {
        if a == b {
            return Err(Refusal::BadAccountKeys);
        }
        Ok(SpaceAccounts { a, b })
    }

    /// Whether `key` is one of the two.
    pub fn contains(&self, key: &[u8; 32]) -> bool {
        *key == self.a || *key == self.b
    }

    /// The same two keys, in either order.
    pub fn same_pair(&self, other: &SpaceAccounts) -> bool {
        (self.a == other.a && self.b == other.b) || (self.a == other.b && self.b == other.a)
    }

    /// The other account's key.
    pub fn other(&self, key: &[u8; 32]) -> Option<[u8; 32]> {
        if *key == self.a {
            Some(self.b)
        } else if *key == self.b {
            Some(self.a)
        } else {
            None
        }
    }

    /// The extension's bytes: `0x01 || a (32) || b (32)`.
    pub fn to_bytes(&self) -> Vec<u8> {
        [&[VERSION][..], &self.a, &self.b].concat()
    }

    /// Parses the extension's bytes.
    pub fn from_bytes(bytes: &[u8]) -> Result<Self, Refusal> {
        if bytes.len() != 65 || bytes[0] != VERSION {
            return Err(Refusal::BadAccountKeys);
        }
        Self::new(bytes[1..33].try_into().expect("length checked"), bytes[33..65].try_into().expect("length checked"))
    }

    /// The group-context extensions a space's group is made with: this one, and a required
    /// capability, so every device that ever joins must understand it.
    pub fn group_context_extensions(&self) -> Extensions<GroupContext> {
        Extensions::from_vec(vec![
            Extension::Unknown(ACCOUNT_KEYS_EXTENSION, UnknownExtension(self.to_bytes())),
            Extension::RequiredCapabilities(RequiredCapabilitiesExtension::new(
                &[ExtensionType::Unknown(ACCOUNT_KEYS_EXTENSION)],
                &[],
                &[],
            )),
        ])
        .expect("two distinct extensions")
    }

    /// Reads the keys from a group context's extensions.
    pub fn from_extensions(extensions: &Extensions<GroupContext>) -> Result<Self, Refusal> {
        match extensions.unknown(ACCOUNT_KEYS_EXTENSION) {
            Some(UnknownExtension(bytes)) => Self::from_bytes(bytes),
            None => Err(Refusal::BadAccountKeys),
        }
    }
}

/// The leaf capabilities every ilov3u device declares: OpenMLS's defaults, the account-keys
/// extension, and the last-resort key-package extension (a key package may only carry extensions
/// its leaf declares).
pub fn capabilities() -> Capabilities {
    Capabilities::builder()
        .extensions(vec![ExtensionType::Unknown(ACCOUNT_KEYS_EXTENSION), ExtensionType::LastResort, ExtensionType::Unknown(crate::LEAF_TIME_EXTENSION)])
        .build()
}

/// The check every device runs on every credential it meets (Welcome, Add, external join,
/// Update): a basic credential, a valid certificate, the certificate's device key equal to the
/// leaf's signature key, and an account key that is one of the space's two.
pub fn check_credential(
    credential: &Credential,
    signature_key: &[u8],
    accounts: &SpaceAccounts,
) -> Result<DeviceCertificate, Refusal> {
    let cert = certificate(credential, signature_key)?;
    if !accounts.contains(&cert.account_key) {
        return Err(Refusal::UnknownAccount);
    }
    Ok(cert)
}

/// The certificate in a credential, checked, before the account key is.
pub fn certificate(credential: &Credential, signature_key: &[u8]) -> Result<DeviceCertificate, Refusal> {
    if credential.credential_type() != CredentialType::Basic {
        return Err(Refusal::BadCertificate);
    }
    let basic = BasicCredential::try_from(credential.clone()).map_err(|_| Refusal::BadCertificate)?;
    let cert = verify_certificate(basic.identity()).map_err(|_| Refusal::BadCertificate)?;
    if cert.device_key.as_slice() != signature_key {
        return Err(Refusal::KeyMismatch);
    }
    Ok(cert)
}

/// The limits: at most 2 accounts, both the space's, and 5 devices each; and no device id twice
/// within an account.
pub fn check_counts<'a>(certs: impl IntoIterator<Item = &'a DeviceCertificate>, accounts: &SpaceAccounts) -> Result<(), Refusal> {
    let mut per_account: BTreeMap<[u8; 32], Vec<&str>> = BTreeMap::new();
    for cert in certs {
        if !accounts.contains(&cert.account_key) {
            return Err(Refusal::UnknownAccount);
        }
        let devices = per_account.entry(cert.account_key).or_default();
        if devices.contains(&cert.device_id.as_str()) {
            return Err(Refusal::DuplicateDevice);
        }
        devices.push(&cert.device_id);
    }
    if per_account.len() > MAX_ACCOUNTS {
        return Err(Refusal::TooManyAccounts);
    }
    if per_account.values().any(|d| d.len() > MAX_DEVICES_PER_ACCOUNT) {
        return Err(Refusal::TooManyDevices);
    }
    Ok(())
}
