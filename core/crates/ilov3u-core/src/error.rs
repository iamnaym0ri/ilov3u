//! The engine's one error type (the FFI maps it onto one enum).

use ilov3u_crypto::CryptoError;
use ilov3u_mls::MlsError;
use ilov3u_store::StoreError;

/// What can go wrong in the engine.
#[derive(Debug, thiserror::Error)]
pub enum CoreError {
    /// Another process holds the store's lock past the wait (the notification extension's 5 s).
    #[error("the store is busy")]
    Busy,
    /// The store key doesn't open this store.
    #[error("the store key does not open this store")]
    WrongKey,
    /// The store failed.
    #[error("store: {0}")]
    Store(String),
    /// The account keys aren't loaded in this process (an extension, or before unlock).
    #[error("the account keys aren't loaded")]
    Locked,
    /// A step that needs something first: an account, a device, a space.
    #[error("not ready: {0}")]
    NotReady(&'static str),
    /// A security check refused something; the space shows a warning.
    #[error("refused: {0}")]
    Refused(String),
    /// A cryptographic check failed.
    #[error("crypto: {0}")]
    Crypto(String),
    /// OpenMLS failed.
    #[error("mls: {0}")]
    Mls(String),
    /// No such item, device or request.
    #[error("not found")]
    NotFound,
    /// Malformed input.
    #[error("malformed: {0}")]
    Format(String),
    /// Something for another account (an item that isn't this person's to edit, say).
    #[error("not allowed: {0}")]
    NotAllowed(&'static str),
}

impl From<StoreError> for CoreError {
    fn from(e: StoreError) -> Self {
        match e {
            StoreError::Busy => CoreError::Busy,
            StoreError::WrongKey => CoreError::WrongKey,
            other => CoreError::Store(other.to_string()),
        }
    }
}

impl From<MlsError> for CoreError {
    fn from(e: MlsError) -> Self {
        match e {
            MlsError::Refused(r) => CoreError::Refused(r.to_string()),
            MlsError::Crypto(c) => CoreError::Crypto(c.to_string()),
            MlsError::NotFound => CoreError::NotFound,
            MlsError::Format => CoreError::Format("an MLS message".into()),
            other => CoreError::Mls(other.to_string()),
        }
    }
}

impl From<CryptoError> for CoreError {
    fn from(e: CryptoError) -> Self {
        CoreError::Crypto(e.to_string())
    }
}

impl From<serde_json::Error> for CoreError {
    fn from(e: serde_json::Error) -> Self {
        CoreError::Format(e.to_string())
    }
}

impl From<std::io::Error> for CoreError {
    fn from(e: std::io::Error) -> Self {
        CoreError::Store(e.to_string())
    }
}
