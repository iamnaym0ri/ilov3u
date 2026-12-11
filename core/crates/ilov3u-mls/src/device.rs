//! One device: its MLS signature key (kept in the provider's storage), its certificate from the
//! account key, and its key packages.

use ilov3u_crypto::cert::{certify_device, verify_certificate, DeviceCertificate};
use openmls::prelude::*;
use openmls_basic_credential::SignatureKeyPair;
use openmls_traits::OpenMlsProvider;

use crate::accounts::capabilities;
use crate::{openmls_err, MlsError, CIPHERSUITE, KEY_PACKAGE_COUNT, KEY_PACKAGE_LIFETIME_SECS};

/// A device's MLS identity.
pub struct Device {
    /// The device's MLS signature key.
    pub signer: SignatureKeyPair,
    /// The credential (the device certificate) and its signature key.
    pub credential: CredentialWithKey,
    /// The certificate's contents.
    pub cert: DeviceCertificate,
}

impl Device {
    /// Makes a new device signature key, has the account key certify it, and keeps the signature
    /// key in the provider's storage.
    pub fn create<P: OpenMlsProvider>(
        provider: &P,
        account_seed: &[u8; 32],
        account_id: &str,
        device_id: &str,
        issued_at: u64,
    ) -> Result<Self, MlsError> {
        let signer = SignatureKeyPair::new(CIPHERSUITE.signature_algorithm()).map_err(openmls_err)?;
        signer.store(provider.storage()).map_err(openmls_err)?;
        let device_key: [u8; 32] = signer.public().try_into().map_err(|_| MlsError::Format)?;
        let cert_bytes = certify_device(account_seed, account_id, device_id, &device_key, issued_at)?;
        Self::from_parts(signer, cert_bytes)
    }

    /// Loads a device from its certificate, reading the signature key back from storage.
    pub fn load<P: OpenMlsProvider>(provider: &P, certificate: &[u8]) -> Result<Self, MlsError> {
        let cert = verify_certificate(certificate)?;
        let signer = SignatureKeyPair::read(provider.storage(), &cert.device_key, CIPHERSUITE.signature_algorithm())
            .ok_or(MlsError::NotFound)?;
        Self::from_parts(signer, certificate.to_vec())
    }

    fn from_parts(signer: SignatureKeyPair, cert_bytes: Vec<u8>) -> Result<Self, MlsError> {
        let cert = verify_certificate(&cert_bytes)?;
        if cert.device_key.as_slice() != signer.public() {
            return Err(MlsError::Format);
        }
        let credential = CredentialWithKey {
            credential: BasicCredential::new(cert_bytes).into(),
            signature_key: signer.to_public_vec().into(),
        };
        Ok(Device { signer, credential, cert })
    }

    /// The certificate's bytes (what the host keeps to load the device again).
    pub fn certificate(&self) -> Vec<u8> {
        BasicCredential::try_from(self.credential.credential.clone())
            .expect("a device's credential is basic")
            .identity()
            .to_vec()
    }

    /// The account key the certificate names.
    pub fn account_key(&self) -> [u8; 32] {
        self.cert.account_key
    }

    fn key_package_builder() -> KeyPackageBuilder {
        KeyPackage::builder()
            .leaf_node_capabilities(capabilities())
            .key_package_lifetime(Lifetime::new(KEY_PACKAGE_LIFETIME_SECS))
    }

    /// One one-time key package (30 days).
    pub fn key_package<P: OpenMlsProvider>(&self, provider: &P) -> Result<KeyPackage, MlsError> {
        Ok(Self::key_package_builder()
            .build(CIPHERSUITE, provider, &self.signer, self.credential.clone())
            .map_err(openmls_err)?
            .key_package()
            .clone())
    }

    /// A one-time key package that runs out `secs` from now (tests of the leaf lifetime checks).
    #[doc(hidden)]
    pub fn key_package_lasting<P: OpenMlsProvider>(&self, provider: &P, secs: u64) -> Result<KeyPackage, MlsError> {
        Ok(KeyPackage::builder()
            .leaf_node_capabilities(capabilities())
            .key_package_lifetime(Lifetime::new(secs))
            .build(CIPHERSUITE, provider, &self.signer, self.credential.clone())
            .map_err(openmls_err)?
            .key_package()
            .clone())
    }

    /// The batch a device uploads: 10 one-time key packages, then the last-resort one, which the
    /// server hands out when the others are used up and never deletes.
    pub fn key_packages<P: OpenMlsProvider>(&self, provider: &P) -> Result<Vec<KeyPackage>, MlsError> {
        let mut out = (0..KEY_PACKAGE_COUNT).map(|_| self.key_package(provider)).collect::<Result<Vec<_>, _>>()?;
        out.push(self.last_resort_key_package(provider)?);
        Ok(out)
    }

    /// The last-resort key package.
    pub fn last_resort_key_package<P: OpenMlsProvider>(&self, provider: &P) -> Result<KeyPackage, MlsError> {
        Ok(Self::key_package_builder()
            .mark_as_last_resort()
            .build(CIPHERSUITE, provider, &self.signer, self.credential.clone())
            .map_err(openmls_err)?
            .key_package()
            .clone())
    }
}
